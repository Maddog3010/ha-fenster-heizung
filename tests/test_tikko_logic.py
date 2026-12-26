"""Tikko im Tablet-Modus: Prüfung und Aufbereitung der Eingaben (reine Logik)."""
from __future__ import annotations

import importlib.util
import pathlib

import pytest

SPEC = importlib.util.spec_from_file_location("tikko_logic", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "tikko_logic.py")
T = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(T)
KEY = "tk_" + "a" * 30


def test_neu_ist_nicht_verbunden_und_zeigt_kein_symbol():
    c = T.default_cfg()
    assert not T.connected(c) and not T.shown(c)
    assert T.public(c)["verbunden"] is False


def test_einrichten_und_schluessel_nie_im_browser():
    c = T.clean_cfg({"url": " http://192.168.2.232:8080/ ", "key": KEY}, None)
    assert c["url"] == "http://192.168.2.232:8080" and T.connected(c) and T.shown(c)
    assert KEY not in str(T.public(c)) and "key" not in T.public(c)


def test_leeres_schluesselfeld_behaelt_den_alten():
    c = T.clean_cfg({"url": "http://tikko.local:8080", "key": KEY}, None)
    c2 = T.clean_cfg({"key": "", "kind_s": 30}, c)
    assert c2["key"] == KEY and c2["kind_s"] == 30


def test_schalter_blendet_das_symbol_aus():
    c = T.clean_cfg({"url": "http://tikko.local", "key": KEY, "an": False}, None)
    assert T.connected(c) and not T.shown(c)


@pytest.mark.parametrize("url", ["ftp://x", "http://", "http://a b", "javascript:alert(1)", "http://x/pfad", "http://a@b", "http://x:99999999"])
def test_falsche_adressen(url):
    with pytest.raises(T.TikkoFehler):
        T.clean_cfg({"url": url}, None)


@pytest.mark.parametrize("key", ["abc", "tk_kurz", "tk_" + "a" * 90, "xx_" + "a" * 30, "tk_ä" + "a" * 30])
def test_falsche_schluessel(key):
    with pytest.raises(T.TikkoFehler):
        T.clean_cfg({"key": key}, None)


def test_zeiten_nur_in_grenzen():
    c = T.clean_cfg({"kind_s": 5, "eltern_s": 99999}, None)
    assert (c["kind_s"], c["eltern_s"]) == (45, 60)
    assert T.clean_cfg({"kind_s": True}, None)["kind_s"] == 45


def test_version():
    assert T.version_ok("3.1.0") and T.version_ok("4.0.2") and not T.version_ok("3.0.0") and not T.version_ok(None) and not T.version_ok("x")


def test_anfrage_an_tikko_nur_bekannte_felder():
    cfg = T.default_cfg()
    assert T.clean_do("stand", {"boese": 1}, cfg) == {"tun": "stand"}
    a = T.clean_do("anmelden", {"id": 3, "pin": "1234", "kind_s": 9999, "token": "x"}, cfg)
    assert a == {"tun": "anmelden", "id": 3, "pin": "1234", "kind_s": 45, "eltern_s": 60}, "Zeiten kommen aus den Einstellungen, nicht vom Tablet"
    assert "pin" not in T.clean_do("anmelden", {"id": 3, "pin": "12ab"}, cfg)
    tok = "t" * 30
    assert T.clean_do("aktion", {"token": tok, "id": 7, "aktion": "passt", "extra": 1}, cfg) == {"tun": "aktion", "token": tok, "id": 7, "aktion": "passt"}
    assert T.clean_do("aktion", {"token": tok, "id": 7, "aktion": "schritt", "schritt": 2, "ok": True}, cfg)["ok"] is True
    assert T.clean_do("aktion", {"token": tok, "id": 7, "aktion": "nochmal", "text": " Ecke fehlt " + "x" * 600}, cfg)["text"].startswith("Ecke fehlt")
    assert len(T.clean_do("aktion", {"token": tok, "id": 7, "aktion": "nochmal", "text": "x" * 600}, cfg)["text"]) == 500


@pytest.mark.parametrize("tun,d", [
    ("loeschen", {}), ("ha-ticket", {}), ("anmelden", {}), ("anmelden", {"id": "3"}), ("anmelden", {"id": True}),
    ("liste", {}), ("liste", {"token": "kurz"}), ("liste", {"token": "a b" * 10}),
    ("aktion", {"token": "t" * 30, "id": 1, "aktion": "loeschen"}), ("aktion", {"token": "t" * 30, "id": 0, "aktion": "passt"}),
    ("aktion", {"token": "t" * 30, "id": 1, "aktion": "schritt"}),
])
def test_unerlaubtes_wird_abgelehnt(tun, d):
    with pytest.raises(T.TikkoFehler):
        T.clean_do(tun, d, T.default_cfg())


def test_fehlertexte():
    assert "Schlüssel" in T.error_text(401, {"fehler": "Der Schlüssel stimmt nicht."})
    assert T.error_text(403, {"fehler": "Die PIN stimmt nicht."}) == "Die PIN stimmt nicht."
    assert T.error_text(500, None) == "Tikko hat nicht richtig geantwortet."


def test_bilder3d_einstellung():
    assert T.default_cfg()["bilder3d"] is True and T.public(T.default_cfg())["bilder3d"] is True
    assert T.clean_cfg({"bilder3d": False}, None)["bilder3d"] is False
    assert T.clean_cfg({"bilder3d": "nein"}, {"bilder3d": True})["bilder3d"] is False, "nur ein echtes True schaltet ein"
    assert T.clean_cfg({"an": True}, {"bilder3d": False})["bilder3d"] is False, "andere Felder lassen die Wahl stehen"
    assert T.public({"url": "http://x:1", "key": "tk_" + "a" * 30})["bilder3d"] is True, "alte Einstellungen ohne das Feld zeigen 3D"
    assert "key" not in T.public({"url": "u", "key": "geheim"})


def test_symbolcodes_vom_tablet():
    assert T.clean_codes(["1f527", "1f527", "1f468-200d-1f9b0", "2699-fe0f"]) == ["1f527", "1f468-200d-1f9b0", "2699-fe0f"]
    assert T.clean_codes(["../x", "1F527", "", "1f527/../..", 5, None, "zz", "1f5271f5271f527"]) == [], "nur Codes wie in Tikko"
    assert T.clean_codes("1f527") == [] and T.clean_codes(None) == [] and T.clean_codes({"a": 1}) == []
    assert len(T.clean_codes([f"{0x1f300 + i:x}" for i in range(100)])) == T.BILD_MAX_STUECK
