"""Gegenstands-Paket „Möbel-Paket Nordisch“ für Modul 0 (nur Sponsor Max). Der Inhalt steht in www/items.json."""
from custom_components.fenster_heizung.addon_api import SWAddon


class Addon(SWAddon):
    """Paket ohne Logik: installiert und aktiv = die Gegenstände erscheinen im Katalog."""


__all__ = ["Addon"]
