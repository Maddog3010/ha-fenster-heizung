"""next2 N9c – aus Addons werden feste Module: Umzug, Sicherung, Schalter und Fehler im echten Home Assistant."""
from __future__ import annotations

import json
import pathlib
import zipfile

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from homeassistant.helpers import entity_registry as er  # noqa: E402
from test_protokoll_echt import D, haus  # noqa: E402, F401

LAMPE = {"e": "light.flur", "n": "Decke Flur", "room": "", "k": "decke", "alloff": True}


@pytest.fixture
def alt(hass, hass_storage):
    """2026.12: Müllabfuhr und Licht laufen, Saugroboter pausiert, Abrechnungen deinstalliert mit behaltenen Daten, dazu Dateien aus dem Katalog."""
    inst = {a: {"v": "1.0.0", "b": 1, "src": "ext", "ts": 1, "paused": a == "saugroboter"} for a in ("muell", "licht", "saugroboter", "gr_wlan")}
    hass_storage[f"{D}_addons"] = {"version": 1, "key": f"{D}_addons", "data": {"inst": inst, "kept": ["abrechnung"], "migrated": ["mm", "li"], "remote": {}, "cat": {}}}
    hass_storage[f"{D}_addon_licht"] = {"version": 1, "key": f"{D}_addon_licht", "data": {"lamps": [LAMPE], "mode": "mine"}}
    er.async_get(hass).async_get_or_create("sensor", D, f"{D}_licht_lampen_an", suggested_object_id="strom_waerme_licht_lampen_an")
    x = pathlib.Path(hass.config.path("strom_waerme_addons")) / "licht"
    x.mkdir(parents=True, exist_ok=True)
    (x / "addon.json").write_text(json.dumps({"id": "licht", "version": "0.9.1"}))
    sp = pathlib.Path(hass.config.path(".storage"))
    sp.mkdir(exist_ok=True)
    (sp / f"{D}_addon_licht").write_text(json.dumps({"data": {"lamps": [LAMPE]}}))
    hass.states.async_set("light.flur", "on", {"friendly_name": "Flur"})
    yield hass_storage
    import shutil
    for o in ("strom_waerme_addons", "strom_waerme_sicherung"):
        shutil.rmtree(hass.config.path(o), ignore_errors=True)
    (sp / f"{D}_addon_licht").unlink(missing_ok=True)


async def test_umzug(alt, haus):  # noqa: F811
    h = haus.h
    M, W = h.data[D]["module_fest"], h.data[D]["wasser"]
    assert {k: W.modules["on"][k] for k in ("mu", "li", "abrechnung", "saugroboter")} == {"mu": True, "li": True, "abrechnung": False, "saugroboter": False}
    assert set(M.live) == {"muell", "licht"} and not M.err
    assert M.live["licht"][1].lamps[0]["n"] == "Decke Flur"   # Daten übernommen
    assert f"{D}_addons" not in alt and alt[f"{D}_wasser"]["data"]["modules"]["on"]["mu"] is True
    assert not pathlib.Path(h.config.path("strom_waerme_addons")).exists()
    z = next(pathlib.Path(h.config.path("strom_waerme_sicherung")).glob("addons-*.zip"))
    n = set(zipfile.ZipFile(z).namelist())
    assert {"addons.json", f"speicher/{D}_addon_licht", "ordner/licht/addon.json"} <= n


async def test_neue_installation_hat_sie_aus(haus):  # noqa: F811
    M = haus.h.data[D]["module_fest"]
    assert not M.live and [x["status"] for x in M.stand()] == ["off"] * 4


async def test_schalter_startet_und_stoppt(haus):  # noqa: F811
    S = haus.h.data[D]
    M, W = S["module_fest"], S["wasser"]
    an = lambda **k: W.async_set_modules({**W.modules, "on": {**W.modules["on"], **k}})  # noqa: E731
    await an(mu=True, li=True, abrechnung=True, saugroboter=True)
    assert set(M.live) == {"muell", "licht", "abrechnung", "saugroboter"}, M.err
    assert "muell" in S and "licht" in S and S["kern"].register.anbieter("muell.naechste_abholung")
    r = await M.async_call("licht", "get", {}, True)
    assert "groups" in r
    await an(mu=False, li=False)
    assert set(M.live) == {"abrechnung", "saugroboter"} and "muell" not in S and "licht" not in S
    # Eine alte Seite oder eine alte Sicherung kennt die Schalter nicht: der Stand bleibt
    await W.async_set_modules({**W.modules, "on": {"ww": True, "en": True, "gs": True}})
    assert set(M.live) == {"abrechnung", "saugroboter"}


async def test_fehler_halten_nur_das_eine_modul_an(haus):  # noqa: F811
    from custom_components.fenster_heizung.modul_basis import ModulFehler
    S = haus.h.data[D]
    M, W = S["module_fest"], S["wasser"]
    await W.async_set_modules({**W.modules, "on": {**W.modules["on"], "li": True, "mu": True}})

    async def kaputt(_d, _a):
        raise RuntimeError("Test")
    M.live["licht"][0].cmd("kaputt", kaputt)
    for _ in range(5):
        with pytest.raises(ModulFehler):
            await M.async_call("licht", "kaputt", {}, True)
    assert set(M.live) == {"muell"} and "Test" in M.err["licht"]
    await M.async_abgleich()
    assert "licht" not in M.live     # bleibt aus, bis jemand „Erneut starten“ drückt
    await M.async_abgleich(neu=True)
    assert "licht" in M.live and not M.err
