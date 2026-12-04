"""Zugangsdaten dürfen nie in Fehlerberichte (Tado-Fall). Ausführen: python3 -m pytest tests/test_zugangsdaten.py"""
import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location("fl", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "fehler_logic.py")
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)

TOKEN = "Qx7aBcDeFgHiJkLmNoPqRsTuVwXyZ-12_abCD"
MSG = f"HTTPSConnectionPool(host='login.tado.com', port=443): Max retries exceeded with url: /oauth2/token?client_id=abc123&grant_type=refresh_token&refresh_token={TOKEN} (Caused by x)"


def test_no_token_in_report():
    for s in (F.sanitize(MSG), F.scrub(MSG), F.scrub(f"refresh_token={TOKEN}"), F.scrub(f"Authorization: Bearer {TOKEN}"), F.scrub(f"key {TOKEN}")):
        assert TOKEN not in s and TOKEN[:10] not in s
    assert "Max retries exceeded" in F.sanitize(MSG)


def test_old_stored_entries_are_cleaned():
    st = F.clean({"items": {"17e961a1b5b3": {"src": "backend", "msg": MSG}}})
    assert TOKEN not in st["items"]["17e961a1b5b3"]["msg"]


def test_normal_messages_stay():
    for s in ("KeyError: 'heater'", "TypeError in _plan_apply_if_due"):
        assert F.scrub(s) == s
