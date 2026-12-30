"""Octopus Energy in einem echten Home Assistant: Anmeldung, Preise für die Module, Zugangsdaten und Fehler (Antworten nachgestellt)."""
import json
import sys
from datetime import timedelta
from pathlib import Path

import pytest
from homeassistant.util import dt as dt_util

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import test_octopus as T  # noqa: E402

from test_protokoll_echt import haus  # noqa: E402, F401
from test_system_echt import Verb, ruf  # noqa: E402

from custom_components.fenster_heizung import api, extbackup  # noqa: E402
from custom_components.fenster_heizung import octopus as OC  # noqa: E402
from custom_components.fenster_heizung.const import DOMAIN  # noqa: E402
from custom_components.fenster_heizung.preisdienst import preis  # noqa: E402
from custom_components.fenster_heizung.stromanbieter import direkt  # noqa: E402


class Netz:
    """Stellt die Schnittstelle nach und merkt sich jede Anfrage."""

    def __init__(self, antwort, pw="geheim-123"):
        self.antwort, self.pw, self.log, self.ablauf = antwort, pw, [], 0

    async def __call__(self, query, var, jwt=""):
        art = "login" if "obtainKrakenToken" in query else "konten" if "viewer" in query else "vertrag"
        self.log.append(art)
        if art == "login":
            if var["password"] != self.pw:
                raise OC.OctopusAbgelehnt("Octopus hat E-Mail oder Passwort nicht angenommen")
            return {"data": {"obtainKrakenToken": {"token": f"jwt{len(self.log)}", "payload": {"exp": dt_util.utcnow().timestamp() + 3600}}}}
        if self.ablauf:
            self.ablauf -= 1
            raise OC.OctopusAbgelaufen("Anmeldung abgelaufen")
        return {"data": {"viewer": {"accounts": [{"number": "A-1"}]}}} if art == "konten" else self.antwort


def neu(hass, antwort):
    m = OC.OctopusManager(hass)
    m._post = Netz(antwort)
    hass.data.setdefault(DOMAIN, {})["octopus"] = m
    return m, m._post


def dyn():
    return T.vertrag(None, T.liste(200, von=dt_util.start_of_local_day()))


async def test_anmelden_speichern_und_laden(hass, hass_storage):
    m, n = neu(hass, dyn())
    assert (await m.async_test("ich@example.de", "falsch"))["error"].startswith("Octopus hat E-Mail")
    assert not (await m.async_test("ohne", "x"))["ok"] and n.log == ["login"]
    r = await m.async_test("ich@example.de", "geheim-123")
    assert r["ok"] and r["homes"][0]["art"] == "dyn" and r["homes"][0]["price_now"] is not None and not m.connected
    await m.async_set("ich@example.de", "geheim-123", r["homes"][0]["id"], "q")
    p = await m.async_prices()
    assert m.connected and len(p["prices"]) >= 184 and m.current_ct(dt_util.now()) is not None and direkt(hass) == ("octopus", m)
    v = m.view()
    assert "geheim" not in json.dumps(v) and v["user"] == "ic…@example.de"
    z = OC.OctopusManager(hass)
    await z.async_start()
    assert z.connected and z.res == "q" and z.home == m.home
    await m.async_set("", "", "", "h")
    assert not m.connected and f"{DOMAIN}_octopus" not in hass_storage and direkt(hass) is None


async def test_zwischenspeicher_und_abgelaufener_schluessel(hass):
    m, n = neu(hass, dyn())
    await m.async_set("ich@example.de", "geheim-123", "", "h")
    a = await m.async_prices()
    assert 45 <= len(a["prices"]) <= 50 and len(a["fein"]) > 180
    anz = len(n.log)
    await m.async_prices()
    assert len(n.log) == anz  # aus dem Zwischenspeicher
    n.ablauf = 1
    await m.async_prices(True)
    assert n.log[anz:] == ["konten", "login", "konten", "vertrag"] and not m.view()["error"]


async def test_abgelehnt_klopft_nicht_weiter_an(hass, caplog):
    m, n = neu(hass, dyn())
    await m.async_set("ich@example.de", "altes-passwort", "", "h")
    for _ in range(5):
        assert await m.async_prices() is None
        await m.async_prices(True)
    assert n.log == ["login"] and "nicht angenommen" in m.view()["error"]
    log = " ".join(r.getMessage() for r in caplog.records if r.name.startswith("custom_components"))
    assert "Octopus Energy" in log and "altes-passwort" not in log and "ich@example.de" not in log


async def test_ausfall_behaelt_die_letzten_preise(hass):
    m, n = neu(hass, dyn())
    await m.async_set("ich@example.de", "geheim-123", "", "h")
    await m.async_prices()

    async def aus(*_a, **_k):
        raise OC.OctopusError("Keine Antwort von Octopus")
    m._post = aus
    assert (await m.async_prices(True))["prices"] and m.view()["error"] == "Keine Antwort von Octopus"


async def test_festpreis_ist_keine_preisquelle(hass):
    m, _ = neu(hass, T.vertrag(T.simple(27.4)))
    await m.async_set("ich@example.de", "geheim-123", "", "h")
    await m.async_prices()
    assert direkt(hass) is None and m.view()["art"] == "fest" and m.view()["price_now"] == 27.4


async def test_verlauf_dynamisch_kommt_aus_modul_14(hass):
    m, _ = neu(hass, dyn())
    await m.async_set("ich@example.de", "geheim-123", "", "h")
    d = dt_util.start_of_local_day() - timedelta(days=1)
    s = int(d.timestamp())
    hass.data[DOMAIN]["tarif"] = type("X", (), {"hist": {d.date().isoformat(): [[s, 900, 20.0], [s + 900, 2700, 28.0]]}, "cfg": {}})()
    assert await m.async_history(d, d + timedelta(days=1)) == {s: 26.0}


@pytest.mark.parametrize("status,body,klasse,text", [
    (200, {"errors": [{"message": "Please, ich@example.de", "extensions": {"errorCode": "KT-CT-1138"}}]}, OC.OctopusAbgelehnt, "Passwort"),
    (200, {"errors": [{"message": "x", "extensions": {"errorCode": "KT-CT-1199"}}]}, OC.OctopusError, "Pause"),
    (200, {"errors": [{"message": "Fehler bei ich@example.de"}]}, OC.OctopusError, "Fehler bei …"),
    (500, {}, OC.OctopusError, "HTTP 500"),
])
async def test_antworten_der_schnittstelle(hass, aioclient_mock, status, body, klasse, text):
    aioclient_mock.post(OC.URL, status=status, json=body)
    with pytest.raises(klasse) as e:
        await OC.OctopusManager(hass)._anmelden("ich@example.de", "geheim-123")
    assert text in str(e.value) and "ich@example.de" not in str(e.value) and "geheim" not in str(e.value)


async def test_module_nutzen_octopus_und_sicherung_enthaelt_nichts(haus):  # noqa: F811
    h = haus.h
    S = h.data[DOMAIN]
    m = S["octopus"]
    m._post = Netz(T.vertrag(T.GO))
    r = (await ruf(h, api.ws_oc_test, email="ich@example.de", pw="geheim-123")).r
    assert r["ok"] and r["homes"][0]["art"] == "fenster"
    v = (await ruf(h, api.ws_oc_set, email="ich@example.de", pw="geheim-123", home=r["homes"][0]["id"], res="q")).r
    assert v["connected"] and [f["ct"] for f in v["fenster"]] == [16.2, 29.5]
    now = dt_util.now()
    soll = 16.2 if now.hour < 5 else 29.5
    w = S["wallbox"]
    assert w._price_now(now) == soll and w._price_view()["src"] == "Octopus Energy"
    lst, quelle, res = await w._price_list(now)
    assert len(lst) >= 184 and quelle == "Octopus Energy · Octopus Go" and res == "q"
    ts = int(dt_util.start_of_local_day().timestamp())
    assert (await w._hist_prices([ts]))[ts] == (16.2, "Octopus Energy")
    t = S["tarif"]
    await t._tick(None)
    assert t.src == "octopus" and t.src_name == "Octopus Energy" and t.at(now) == soll and t.found()[0]["id"] == "octopus" and len(t.fein) >= 184
    p = preis(h, "strom", now)
    assert p["ct"] == soll and p["dyn"]
    assert (await t.async_set({"src": "octopus"}))["cfg"]["src"] == "octopus"
    a = json.dumps((await ruf(h, api.ws_backup_datei)).r["data"], default=str)
    b = json.dumps(await extbackup.build_payload(h, {"settings": True, "rooms": True, "stats": True, "bg": True}, "x"), default=str)
    assert not any(x in y for x in ("geheim-123", "ich@example.de") for y in (a, b))
    gast = Verb()
    gast.user.is_admin = False
    f = api.ws_oc_get
    while hasattr(f, "__wrapped__"):
        f = f.__wrapped__
    await f(h, gast, {"id": 1})
    assert gast.r["connected"] and not {"user", "home_id", "homes"} & set(gast.r)
