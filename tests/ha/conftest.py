"""Tests im echten Home Assistant (nur mit pytest-homeassistant-custom-component, sonst übersprungen).

Einrichten:  python3 -m venv ha-venv && ha-venv/bin/pip install homeassistant pytest-homeassistant-custom-component
Starten:     ha-venv/bin/python -m pytest -q tests/ha --asyncio-mode=auto -p no:cacheprovider
"""
import importlib.util
import pathlib

import pytest

if importlib.util.find_spec("pytest_homeassistant_custom_component") is None:
    collect_ignore_glob = ["test_*.py"]   # ohne echtes Home Assistant: überspringen
else:
    import custom_components  # Paket der Testhilfe: um den Ordner dieses Repos erweitern

    _ORDNER = str(pathlib.Path(__file__).resolve().parents[2] / "custom_components")
    if _ORDNER not in custom_components.__path__:
        custom_components.__path__.insert(0, _ORDNER)

    @pytest.fixture(autouse=True)
    def _eigene(enable_custom_integrations):
        yield
