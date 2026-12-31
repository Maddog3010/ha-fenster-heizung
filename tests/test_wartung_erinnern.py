"""Modul 15, Schritt W1: Erinnern an fällige Termine – Meldung, Knöpfe, Nachhaken, Urlaub, Neustart und Briefing.

Ausführen: python3 -m pytest tests/test_wartung_erinnern.py
"""
from __future__ import annotations

import sys
import types
from datetime import datetime, timedelta, timezone

import pathlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import test_wartung as T  # noqa: E402

W, run = T.W, T.run
H1, H2 = "notify.mobile_app_iphone_a", "notify.mobile_app_tablet_b"


def _am(tag: str, zeit: str = "08:20"):
    T.NOW[0] = datetime.fromisoformat(f"{tag}T{zeit}:00").replace(tzinfo=timezone.utc)


def _m(*termine, to=(H1, H2), data=None, **mel):
    m = W.WartungManager(T._Hass())
    m._store.data = data
    m._max = lambda: False      # Erinnern gibt es ohne Sponsor
    run(m.async_start())
    for t in termine:
        run(m.async_save_task(t))
    if to is not None:
        run(m.async_mel_set({"to": list(to), **mel}))
    return m


def _t(name="Heizungswartung", last="2026-01-01", every=1, unit="y", lead=14, **kw):
    return {"name": name, "last": last, "every": every, "unit": unit, "lead": lead, **kw}


def _gesendet(m, svc="mobile_app_iphone_a"):
    return [c[2] for c in m.hass.services.calls if c[1] == svc and c[2]["message"] != "clear_notification"]


def _knopf(m, art, d, user=None):
    a = next(x["action"] for x in d["data"]["actions"] if x["action"].startswith(f"SWWA_{art}_"))
    run(m._mel_knopf(types.SimpleNamespace(data={"action": a}, context=types.SimpleNamespace(user_id=user))))


def _laeuft(m, von: str, tage: int):
    """Jeden Tag um 8:20 Uhr ein Takt. Gibt die Tage mit Meldung zurück."""
    d0, out = datetime.fromisoformat(von), []
    for i in range(tage):
        tag = (d0 + timedelta(days=i)).date().isoformat()
        _am(tag)
        n = len(_gesendet(m))
        run(m.mel_takt())
        if len(_gesendet(m)) > n:
            out.append(tag)
    return out


def teardown_function(_f):
    T.NOW[0] = datetime(2026, 11, 21, 20, 0, tzinfo=timezone.utc)


def test_ueberfaelliger_termin_wird_gemeldet():
    _am("2027-01-06")
    m = _m(_t(area="Heizraum", note="Firma Muster"))
    assert run(m.mel_takt()) == 1
    d = _gesendet(m)[0]
    assert d["title"] == "Heizungswartung: seit 5 Tagen fällig" and "Heizraum" in d["message"] and "Firma Muster" in d["message"]
    assert [a["title"] for a in d["data"]["actions"]] == ["Erledigt", "In 3 Tagen", "Öffnen"]
    assert len(_gesendet(m, "mobile_app_tablet_b")) == 1
    assert run(m.mel_takt()) == 0 and len(_gesendet(m)) == 1      # am selben Tag kein zweites Mal
    assert m.hass.bus.events[-1][0] == "fenster_heizung_wartung_faellig"


def test_vorher_am_tag_und_jede_woche():
    m = _m(_t())
    assert _laeuft(m, "2026-12-10", 50) == ["2026-12-18", "2027-01-01", "2027-01-08", "2027-01-15", "2027-01-22"]


def test_nachhaken_aus():
    m = _m(_t(), nach=False)
    assert _laeuft(m, "2026-12-10", 50) == ["2026-12-18", "2027-01-01"]


def test_ohne_vorwarnung():
    m = _m(_t(lead=0), nach=False)
    assert _laeuft(m, "2026-12-10", 40) == ["2027-01-01"]


def test_erst_zur_eingestellten_uhrzeit_und_nie_nachts():
    m = _m(_t(), zeit="17:15")
    _am("2027-01-01", "08:20")
    assert run(m.mel_takt()) == 0
    _am("2027-01-01", "22:30")
    assert run(m.mel_takt()) == 0
    _am("2027-01-01", "17:20")
    assert run(m.mel_takt()) == 1


def test_mehrere_in_einer_meldung():
    _am("2027-01-01")
    m = _m(_t(), _t("Filter", "2026-06-01", 6, "m"), _t("Schornsteinfeger", "2026-01-12"), _t("Rinne", "2026-11-01"), _t("Aus", off=True))
    assert run(m.mel_takt()) == 3
    d = _gesendet(m)
    assert len(d) == 1 and d[0]["title"] == "2 Wartungen sind fällig"
    z = d[0]["message"].splitlines()
    assert z[0].startswith("• Filter") and z[1] == "• Heizungswartung: heute fällig" and z[2] == "Bald: Schornsteinfeger in 11 Tagen"
    _knopf(m, "OK", d[0])
    last = {t["name"]: t["last"] for t in m.tasks}
    assert last["Filter"] == last["Heizungswartung"] == "2027-01-01" and last["Schornsteinfeger"] == "2026-01-12"     # nur Fälliges


def test_knopf_erledigt_zaehlt_nur_einmal_und_merkt_wer():
    _am("2027-01-01")
    m = _m(_t())

    async def nutzer(uid):
        return types.SimpleNamespace(name="Anna") if uid == "u1" else None
    m.hass.auth = types.SimpleNamespace(async_get_user=nutzer)
    run(m.mel_takt())
    d = _gesendet(m)[0]
    _knopf(m, "OK", d, "u1")
    _knopf(m, "OK", d, "u2")
    assert len(m.tasks[0]["hist"]) == 1 and m.tasks[0]["hist"][0]["who"] == "Anna"
    weg = [c for c in m.hass.services.calls if c[2]["message"] == "clear_notification"]
    assert {c[1] for c in weg} == {"mobile_app_iphone_a", "mobile_app_tablet_b"}
    run(m._mel_knopf(types.SimpleNamespace(data={"action": "SWWA_OK_00000000"})))     # unbekannt: nichts
    run(m._mel_knopf(types.SimpleNamespace(data={})))
    assert len(m.tasks[0]["hist"]) == 1


def test_in_drei_tagen():
    m = _m(_t(), nach=False)
    _am("2027-01-01")
    run(m.mel_takt())
    _knopf(m, "SP", _gesendet(m)[0])
    assert m.tasks[0]["last"] == "2026-01-01"
    assert _laeuft(m, "2027-01-02", 20) == ["2027-01-04"]


def test_neue_runde_nach_erledigt():
    m = _m(_t(every=1, unit="m", last="2026-12-01", lead=3), nach=False)
    assert _laeuft(m, "2026-12-20", 15) == ["2026-12-29", "2027-01-01"]
    _am("2027-01-05")
    run(m.async_done(m.tasks[0]["id"]))
    assert _laeuft(m, "2027-01-06", 40) == ["2027-02-02", "2027-02-05"]


def test_rueckgaengig_meldet_nicht_doppelt():
    m = _m(_t(), nach=False)
    _am("2027-01-01")
    run(m.mel_takt())
    run(m.async_done(m.tasks[0]["id"]))
    run(m.async_undo(m.tasks[0]["id"]))
    assert _laeuft(m, "2027-01-02", 5) == []


def test_neustart_behaelt_merker():
    _am("2027-01-01")
    m = _m(_t())
    run(m.mel_takt())
    neu = _m(data=T._json.loads(T._json.dumps(m._store.saved)), to=None)
    assert neu.mel["to"] == [H1, H2] and run(neu.mel_takt()) == 0
    assert _laeuft(neu, "2027-01-02", 7) == ["2027-01-08"]


def test_urlaub_wartet_bis_zur_rueckkehr():
    m = _m(_t())
    modus = ["vacation"]
    m.hass.data["fenster_heizung"] = {"presence": types.SimpleNamespace(effective=lambda: modus[0])}
    assert _laeuft(m, "2027-01-01", 6) == []
    modus[0] = "home"
    assert _laeuft(m, "2027-01-07", 3) == ["2027-01-07"]


def test_ohne_empfaenger_ausgeschaltet_und_modul_aus():
    _am("2027-01-01")
    m = _m(_t(), to=None)
    assert run(m.mel_takt()) == 0 and m.hass.services.calls == [] and not m.mel["gefragt"]
    run(m.async_mel_set({"to": [H1], "an": False}))
    assert run(m.mel_takt()) == 0
    run(m.async_mel_set({"an": True}))
    m.hass.data["fenster_heizung"] = {"wasser": types.SimpleNamespace(modules={"on": {"wa": False}})}
    assert run(m.mel_takt()) == 0 and m.termin_zeile() is None
    m.hass.data["fenster_heizung"]["wasser"].modules["on"]["wa"] = True
    assert run(m.mel_takt()) == 1


def test_dienst_fehlt():
    _am("2027-01-01")
    m = _m(_t())
    gut = m.hass.services.async_call

    async def kaputt(dom, svc, data, blocking=False):
        raise RuntimeError("not found")
    m.hass.services.async_call = kaputt
    assert run(m.mel_takt()) == 0
    m.hass.services.async_call = gut
    assert run(m.mel_takt()) == 0                      # nicht alle fünf Minuten neu
    assert _laeuft(m, "2027-01-02", 2) == ["2027-01-02"]


def test_einstellungen_geprueft():
    E = W.E
    c = E.clean_mel({"to": [H1, H1, "light.x", 5, "notify.böse"], "zeit": "25:00", "tag": "gestern", "pak": {"zz": {}, "0a1b2c3d": {"a": 1}}})
    assert c["to"] == [H1] and c["zeit"] == E.ZEIT_DEF and c["tag"] == "" and c["pak"] == {"0a1b2c3d": {"a": "1"}}
    assert E.clean_mel("x")["an"] is True and E.clean_rem({"z": "a", "s": "tag", "d": "kaputt"}) == {}
    m = _m()
    run(m.async_mel_set({"pak": {"0a1b2c3d": {"a": "b"}}, "tag": "2099-01-01"}))      # Merker kommen nie aus der Oberfläche
    assert m.mel["pak"] == {} and m.mel["tag"] == ""


def test_viele_termine_bleiben_kurz():
    _am("2027-01-01")
    m = _m(*[_t(f"Termin {i:02d}") for i in range(30)])
    run(m.mel_takt())
    d = _gesendet(m)[0]
    assert d["title"] == "30 Wartungen sind fällig" and len(d["message"].splitlines()) == 8 and d["message"].endswith("und 23 weitere")


def test_briefing_zeile():
    _am("2027-01-03")
    assert _m().termin_zeile() is None
    assert _m(_t()).termin_zeile() == "🔧 Heizungswartung: seit 2 Tagen fällig"
    assert _m(_t(), _t("Filter")).termin_zeile() == "🔧 2 Wartungen fällig: Heizungswartung, Filter"


def test_fahrten_voll():
    s = {"st": "due", "days": 0, "voll": True, "zahl": 5012.0}
    assert W.E.wann(s) == "nach 5.012 Fahrten fällig" and W.E.wann(s, {"zae": {"typ": "laeufe"}}) == "nach 5.012 Läufen fällig"
