"""Einstellungen › System im echten Home Assistant: Sicherung vollständig, Einlesen lädt neu, Verlauf und Rücknahme für alle Module."""
from __future__ import annotations

import json
from types import SimpleNamespace

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_protokoll_echt import D, haus  # noqa: E402, F401

from custom_components.fenster_heizung import api, extbackup  # noqa: E402


class Verb:
    def __init__(self):
        self.r, self.e, self.user = None, None, SimpleNamespace(name="Maddog", is_admin=True, id="u1")

    def send_result(self, _i, r=None):
        self.r = r

    def send_error(self, _i, c, t):
        self.e = (c, t)


async def ruf(h, fn, **msg):
    while hasattr(fn, "__wrapped__"):
        fn = fn.__wrapped__
    v = Verb()
    await fn(h, v, {"id": 1, **msg})
    await h.async_block_till_done()
    return v


async def _veraendern(S):
    await S["general"].async_set({**S["general"].data, "summer": {**S["general"].data["summer"], "mode": "on", "temp": 21.5}})
    await S["haus"].async_set({"gas": {**S["haus"].data["gas"], "price": 9.9}})
    await S["wallbox"].async_set({"max_a": 11, "price": 33.0})
    await S["solar"].async_set({**S["solar"].cfg})
    S["kern"].meldungen.cfg["ruhe"] = {**S["kern"].meldungen.cfg["ruhe"], "an": True, "von": "21:15"}
    await S["kern"].meldungen._store.async_save(S["kern"].meldungen._daten())
    await S["beschattung"].tun("einstellen", {"schatten": 65})
    await S["batterie"].tun("einstellen", {"netz_ziel": 85})


def _stand(S):
    return {"sommer": S["general"].data["summer"], "gas": S["haus"].data["gas"]["price"], "ruhe": S["kern"].meldungen.cfg["ruhe"],
            "schatten": S["beschattung"].cfg["schatten"], "ziel": S["batterie"].cfg["netz_ziel"], "wb": {k: v for k, v in S["wallbox"].cfg.items() if k != "vs"}}


@pytest.mark.parametrize("weg", ["datei", "homeserver", "teile"])
async def test_sicherung_hin_und_zurueck(haus, weg):  # noqa: F811
    h = haus.h
    S = h.data[D]
    leer = json.loads(json.dumps(_stand(S)))
    await _veraendern(S)
    soll = json.loads(json.dumps(_stand(S)))
    assert soll != leer
    if weg == "homeserver":
        d = json.loads(json.dumps(await extbackup.build_payload(h, {"settings": True, "rooms": True, "stats": True, "bg": True}, "x"), default=str))
    else:
        d = (await ruf(h, api.ws_backup_datei)).r["data"]
    assert {"general", "haus", "wallbox", "batterie", "beschattung", "meldestelle"} <= set(d["stores"]) and not {"sponsor", "tibber", "tikko", "extbak"} & set(d["stores"])
    # alles wieder verstellen
    g = S["general"].data
    await S["general"].async_set({**g, "summer": {**g["summer"], "mode": "off", "temp": 16.0}})
    await S["haus"].async_set({"gas": {**S["haus"].data["gas"], "price": 14.0}})
    await S["beschattung"].tun("einstellen", {"schatten": 20})
    await S["batterie"].tun("einstellen", {"netz_ziel": 60})
    S["kern"].meldungen.cfg["ruhe"]["von"] = "23:45"
    S["kern"].meldungen._speichern(0)
    alt, S["panel"] = S["general"], True
    if weg == "teile":
        t = json.dumps(d)
        n = len(t) // 3 + 1
        st = [t[i:i + n] for i in range(0, len(t), n)]
        for i, x in enumerate(st):
            v = await ruf(h, api.ws_restore_teil, n=i, von=len(st), text=x)
    else:
        v = await ruf(h, api.ws_restore, data=d)
    assert v.e is None and v.r["rooms"] == 2 and v.r["staged"] >= 6
    await h.async_block_till_done()
    S = h.data[D]
    assert (await ruf(h, api.ws_bereit)).r["bereit"] is True
    assert S["general"] is not alt and S.get("panel") is True   # neu geladen, die Seite blieb stehen
    assert json.loads(json.dumps(_stand(S))) == soll
    # noch einmal neu laden: der Stand steht wirklich in der Datei, nichts Altes kommt zurück
    from custom_components.fenster_heizung import async_alles_neu_laden
    await async_alles_neu_laden(h)
    await h.async_block_till_done()
    assert json.loads(json.dumps(_stand(h.data[D]))) == soll


async def test_kaputte_datei_aendert_nichts(haus):  # noqa: F811
    h = haus.h
    v = await ruf(h, api.ws_restore, data={"app": "x"})
    assert v.e[0] == "invalid_input" and not h.data[D].get("neuladen")
    v = await ruf(h, api.ws_restore_teil, n=1, von=2, text="{}")
    assert v.e[0] == "invalid_input"


async def test_frueherer_stand_trotz_neuer_kopie(haus):  # noqa: F811
    """Die Vormerkung zeigte auf eine Nummer: Kam vor dem Neustart eine Kopie dazu, wurde der falsche Stand geladen."""
    from custom_components.fenster_heizung.backup import SafeStore

    h = haus.h
    st = SafeStore(h, 1, f"{D}_probe")
    for i in range(3):
        st._prev = None
        st._add_snap({"a": i, "b": "x", "c": 5})
    assert await st.async_mark_restore(2)
    st._add_snap({"a": 99, "b": "y", "c": 5})
    st._flush_bk()
    await st.async_fertig()
    neu = SafeStore(h, 1, f"{D}_probe")
    assert await neu.async_load() == {"a": 0, "b": "x", "c": 5}


async def test_verlauf_und_ruecknahme_je_modul(haus):  # noqa: F811
    h = haus.h
    S = h.data[D]
    V = S["verlauf"]
    await S["wallbox"]._tick(None)   # die einmalige Übernahme alter Einstellungen (vs 4) gehört nicht zum Verlauf dieses Tests
    assert S["wallbox"].cfg["vs"] == 4
    vor = _stand(S)
    vor = json.loads(json.dumps(vor))
    await S["haus"].async_set({"gas": {**S["haus"].data["gas"], "price": 9.9}})
    await S["beschattung"].tun("einstellen", {"schatten": 65})
    await S["batterie"].tun("einstellen", {"netz_ziel": 85})
    feld = next(k for k, v in S["wallbox"].cfg.items() if isinstance(v, bool) and k not in ("enabled",))
    await S["wallbox"].async_set({feld: not S["wallbox"].cfg[feld]})
    pfade = {e["path"] for e in V.log}
    assert {"haus.gas.price", "beschattung.schatten", "batterie.netz_ziel", f"wallbox.{feld}"} <= pfade
    for p in ("haus.gas.price", "beschattung.schatten", "batterie.netz_ziel", f"wallbox.{feld}"):
        e = next(x for x in V.log if x["path"] == p and not x.get("note"))
        v = await ruf(h, api.ws_log_undo, entry=e["id"])
        assert v.e is None, (p, v.e)
    assert json.loads(json.dumps(_stand(S))) == vor


async def test_ruecknahme_meldet_wenn_nichts_geschah(haus, monkeypatch):  # noqa: F811
    h = haus.h
    S = h.data[D]
    await S["haus"].async_set({"gas": {**S["haus"].data["gas"], "price": 9.9}})
    e = S["verlauf"].log[0]

    async def nichts(_raw):
        return {}

    monkeypatch.setattr(S["haus"], "async_set", nichts)
    v = await ruf(h, api.ws_log_undo, entry=e["id"])
    assert v.e and "nicht wieder einstellen" in v.e[1] and not e.get("undone")


async def test_batterie_eine_schwelle(haus):  # noqa: F811
    h = haus.h
    dg = h.data[D]["diag"]
    h.data[D]["layout"] = {**h.data[D]["layout"], "start": {"bat": 5}}
    assert dg._cfg()["warn"] == 5
    h.data[D]["layout"]["start"] = {}
    assert dg._cfg()["warn"] == 15


async def test_ablage_ohne_adresse_sagt_es(haus):  # noqa: F811
    x = extbackup.ExtBackup(haus.h)
    await x.async_start()
    assert (await x.async_set({"on": True, "kind": "webdav", "url": ""}))["fehlt"] == "Adresse fehlt"
    assert extbackup.public({**x.cfg, "url": "https://nas/x"})["fehlt"] == ""
    assert extbackup.public({**x.cfg, "on": False})["fehlt"] == ""
