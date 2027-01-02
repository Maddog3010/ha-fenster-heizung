"""Modul 8 · Laden unterwegs: Bereinigung der Einträge."""
import importlib.util
import pathlib
import sys

p = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "away_logic.py"
spec = importlib.util.spec_from_file_location("fh_away_logic", p)
A = importlib.util.module_from_spec(spec)
sys.modules["fh_away_logic"] = A
spec.loader.exec_module(A)
clean_away = A.clean_away


def test_leer_und_falsch():
    assert clean_away(None) == {"home": 30, "rows": []}
    assert clean_away({"home": 500, "rows": "x"}) == {"home": 30, "rows": []}


def test_gueltiger_eintrag():
    r = clean_away({"home": 28, "rows": [{"id": "ab1", "d": "2026-12-09", "o": "Ionity <b>", "kwh": "38.5", "eur": 19.64, "km": 310.4}]})
    assert r["home"] == 28
    assert r["rows"][0]["km"] == 310 and r["rows"][0]["kwh"] == 38.5 and "<" not in r["rows"][0]["o"]


def test_ungueltige_werden_verworfen():
    rows = [
        {"id": "a", "d": "2026-12-09", "kwh": 10, "eur": 5},
        {"id": "a", "d": "2026-12-09", "kwh": 10, "eur": 5},  # doppelte ID
        {"id": "b", "d": "09.12.2026", "kwh": 10, "eur": 5},  # Datum
        {"id": "c", "d": "2026-12-09", "kwh": 0, "eur": 5},  # keine kWh
        {"id": "d", "d": "2026-12-09", "kwh": 10, "eur": -1},  # negativer Betrag
        {"id": "e", "d": "2026-12-09", "kwh": 10, "eur": 5, "km": 99999},  # unplausible Strecke
        {"id": "f", "d": "2026-12-10", "o": "<script>x</script>", "kwh": 10.456, "eur": 5.555},
    ]
    r = clean_away({"rows": rows})["rows"]
    assert [x["id"] for x in r] == ["a", "f"]
    assert "<" not in r[1]["o"] and r[1]["kwh"] == 10.46


def test_obergrenze():
    rows = [{"id": f"i{n}", "d": "2026-12-09", "kwh": 1, "eur": 1} for n in range(400)]
    assert len(clean_away({"rows": rows})["rows"]) == 300


def test_winzige_menge_faellt_weg():
    """Unter 0,01 kWh wurde auf 0,0 gerundet, danach teilte Modul 20 beim Preis je kWh durch null."""
    r = {"id": "a", "d": "2027-01-01", "eur": 1, "km": 0}
    assert clean_away({"rows": [{**r, "kwh": 0.004}]})["rows"] == []
    assert clean_away({"rows": [{**r, "kwh": 0.01}]})["rows"][0]["kwh"] == 0.01
