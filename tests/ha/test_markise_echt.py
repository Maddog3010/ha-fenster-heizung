"""Modul 6, Teil 4: Markise, Windgrenze, Urlaub, Tags und Fehler-Check in einem echten Home Assistant."""
from __future__ import annotations

import time
from datetime import datetime, timedelta
from unittest.mock import patch

import pytest

pytest.importorskip("pytest_homeassistant_custom_component")
from test_beschattung_echt import D, K, R, T, Z, geprueft  # noqa: E402, F401
from test_beschattung_zeiten_echt import FEST, bis, liste  # noqa: E402
from test_protokoll_echt import TZ, haus  # noqa: E402, F401

MA, WIND, NASS = "cover.markise", "sensor.ws90_boeen", "binary_sensor.regen"


class Wetter:
    """Modul 9 mit gestellter Vorhersage. Windmesser und Regenmelder sind echte Entitäten."""

    def __init__(self, b, w):
        self.b, self.w, self.boeen, self.cond, self.warn = b, w, {}, {}, []

    def fc(self):
        self.w._now = {"temp": 26.0, "wind": 6.0, "boe": True, "cond": "sunny", "rain": None, "rain_src": "", "wet": None}
        t0 = datetime.fromtimestamp(time.time(), TZ).replace(minute=0, second=0, microsecond=0)
        self.w._fc = [{"t": (t0 + timedelta(hours=i)).isoformat(), "temp": 26.0, "wind": self.boeen.get((t0 + timedelta(hours=i)).hour, 8), "boe": True, "cond": self.cond.get((t0 + timedelta(hours=i)).hour, "sunny"), "p": 0} for i in range(30)]

    def wind(self, v):
        self.b.S(WIND, str(v), {"unit_of_measurement": "km/h", "friendly_name": "WS90 Böen"})


@pytest.fixture
async def A(R):  # noqa: F811
    """14. Juli, 11 Uhr, ruhiges Wetter, Terrasse nach Süden."""
    h, w = R.haus.h, R.haus.h.data[D]["wetter"]
    await h.config.async_update(latitude=51.16, longitude=10.45)
    R.haus.f.move_to(datetime(2027, 7, 14, 11, 0, tzinfo=TZ))
    R.S(MA, "closed", {"current_position": 0, "supported_features": 15, "device_class": "awning", "friendly_name": "Markise"})
    R.S(NASS, "off", {"friendly_name": "Regen"})
    w.cfg["wind"], w.cfg["wet"] = WIND, NASS
    R.we = Wetter(R, w)
    R.we.wind(6)
    alt = R.umwelt

    def umwelt():
        R.we.fc()
        return alt()
    R.nachrichten = []

    async def nachricht(t, x, sofort=False):
        R.nachrichten.append((t, sofort))
    with patch.object(w, "active", lambda: True), patch.object(w, "kern_warnungen", lambda: R.we.warn), patch.object(R, "umwelt", umwelt), patch.object(R, "_sonnig", lambda: (R.sonnig, "laut Test", "ja")), \
            patch.object(R, "_nachricht", nachricht):
        R.sonnig = True
        await R.tun("einstellen", {"markisen": [{"e": MA, "seite": "S"}]})
        yield R


def pos(b):
    return b.mstand(b._m(MA))["pos"]


async def mprobe(b, stufe="schuetzen", ruhig=True):
    await b.tun("markise_probe", {"e": MA})
    await b.tun("markise_probe_antwort", {"e": MA, "sah": "raus"})
    await b.tun("einstellen", {"markisen": [{**b.cfg["markisen"][0], "stufe": stufe}]})
    if ruhig:
        await b.tun("markise_fahren", {"e": MA, "ziel": 0})
        await b.haus.vor(minutes=2)
        b.mhand.clear()
        b.sp.clear()


async def raus(b, trotz=False):
    await b.tun("markise_fahren", {"e": MA, "ziel": 100, "trotzdem": trotz})
    await b.haus.vor(minutes=1)
    assert pos(b) == 100
    b.sp.clear()


async def test_auswahl_und_ohne_probe_faehrt_nichts(A):
    g = next(x for x in A.gefunden() if x["e"] == MA)
    assert g["markise"] and g["da"] and "cover.garagentor" not in [x["e"] for x in A.gefunden()]
    with pytest.raises(ValueError, match="Tore"):
        await A.tun("einstellen", {"markisen": [{"e": "cover.garagentor"}]})
    with pytest.raises(ValueError, match="Markise"):
        await A.tun("einstellen", {"laeden": [{"e": MA}]})
    with pytest.raises(ValueError, match="Fahrprobe"):
        await A.tun("markise_fahren", {"e": MA, "ziel": 0})
    await A.tun("einstellen", {"markisen": [{"e": MA, "raus": "open", "stufe": "beschatten", "lauf": 5}]})      # lässt sich nicht behaupten
    m = A.cfg["markisen"][0]
    assert m["raus"] == "" and m["stufe"] == "knoepfe" and m["lauf"] == 0


@pytest.mark.parametrize("sah,befehl,um", [("raus", "open", False), ("rein", "close", True)])
async def test_fahrprobe(A, sah, befehl, um):
    r = await A.tun("markise_probe", {"e": MA})
    assert r["haelt"] and [x[1] for x in A.sp] == ["open_cover", "stop_cover"]
    assert (await A.tun("markise_probe_antwort", {"e": MA, "sah": sah}))["fertig"]
    m = A.cfg["markisen"][0]
    assert m["raus"] == befehl and m["um"] is um
    A.sp.clear()
    await A.tun("markise_fahren", {"e": MA, "ziel": 100})
    await A.haus.h.async_block_till_done()
    assert A.sp == [(MA, f"{befehl}_cover", None)]


async def test_boee_faehrt_sofort_ein(A):
    await mprobe(A)
    await raus(A)
    A.we.wind(27)
    await A.haus.h.async_block_till_done()
    assert A.sp == []
    A.we.wind(31)
    await A.haus.h.async_block_till_done()                                   # ohne auf den Takt zu warten
    assert A.sp == [(MA, "close_cover", None)] and "Böe 31 km/h" in liste(A)[-1]["unter"] and ("Die Markise fährt ein", False) in A.nachrichten
    with pytest.raises(ValueError, match="Gerade nicht"):
        await A.tun("markise_fahren", {"e": MA, "ziel": 100, "trotzdem": True})


async def test_nur_mittlerer_wind_wird_hochgerechnet(A):
    A.haus.h.data[D]["wetter"].cfg["wind"] = "sensor.windgeschwindigkeit"
    A.S("sensor.windgeschwindigkeit", "20", {"unit_of_measurement": "km/h"})
    u = A.umwelt()
    assert u["wind"]["wert"] == 30 and u["geschaetzt"] and A.mgruende(A.cfg["markisen"][0], u)[0]["art"] == "boe"


async def test_vorhersage_und_warnung(A):
    await mprobe(A)
    await raus(A)
    A.we.boeen[13] = 40
    await bis(A, 12, 20)
    assert A.sp == []
    await A.haus.vor(minutes=12)
    assert A.sp == [(MA, "close_cover", None)] and "ab 13:00 Uhr" in liste(A)[-1]["unter"]


async def test_amtliches_gewitter(A):
    await mprobe(A)
    await raus(A)
    A.we.warn = [{"art": "thunder", "amtlich": True, "stufe": 2, "von": (datetime.fromtimestamp(time.time(), TZ) + timedelta(minutes=50)).isoformat(), "bis": ""}]
    await A.haus.vor(minutes=2)
    assert A.sp == [(MA, "close_cover", None)]


async def test_regen_und_wer_trotzdem_ausfaehrt(A):
    from custom_components.fenster_heizung.beschattung import Einwand
    await mprobe(A)
    await raus(A)
    A.S(NASS, "on")
    await A.haus.h.async_block_till_done()
    assert A.sp == [(MA, "close_cover", None)]
    await A.haus.vor(minutes=1)
    with pytest.raises(Einwand, match="regnet"):
        await A.tun("markise_fahren", {"e": MA, "ziel": 100})
    await raus(A, True)
    await A.haus.vor(minutes=10)
    assert A.sp == []                                                        # du hast es so gewollt
    A.we.wind(35)
    await A.haus.h.async_block_till_done()
    assert A.sp == [(MA, "close_cover", None)]                               # gegen Wind gilt das nie


async def test_abends_und_nur_knoepfe(A):
    await mprobe(A)
    await raus(A)
    await bis(A, 21, 40)
    assert A.sp == [(MA, "close_cover", None)] and liste(A)[-1]["unter"] == "Die Sonne ist untergegangen"


async def test_nur_knoepfe_faehrt_nichts_von_selbst(A):
    await mprobe(A, "knoepfe")
    await raus(A)
    A.we.wind(45)
    await A.haus.vor(minutes=3)
    assert A.sp == [] and A.snapshot()["markisen"][0]["gruende"][0]["art"] == "boe"


async def test_ohne_jeden_wetterwert(A):
    await mprobe(A)
    await raus(A)
    A.S(WIND, "unavailable")
    w = A.haus.h.data[D]["wetter"]
    with patch.object(A.we, "fc", lambda: (setattr(w, "_fc", []), setattr(w, "_now", {}))):
        await A.haus.vor(minutes=20)
        assert A.sp == []
        await A.haus.vor(minutes=12)
    assert A.sp == [(MA, "close_cover", None)]


async def test_antrieb_klemmt_dann_sofort_meldung(A):
    await mprobe(A)
    await raus(A)
    A.klemmt.add(MA)
    A.we.wind(40)
    await A.haus.vor(minutes=6)
    assert [x[1] for x in A.sp][:2] == ["close_cover", "close_cover"] and ("Die Markise ist noch draußen", True) in A.nachrichten and A.fehler[MA]


async def test_antrieb_ohne_rueckmeldung_bekommt_den_befehl_zweimal(A):
    A.S(MA, "open", {"supported_features": 11, "assumed_state": True, "device_class": "awning", "friendly_name": "Markise"})
    await mprobe(A, ruhig=False)
    await A.tun("markise_fahren", {"e": MA, "ziel": 100})
    await A.haus.vor(minutes=3)
    A.sp.clear()
    A.we.wind(40)
    await A.haus.vor(minutes=10)
    assert [x[1] for x in A.sp] == ["close_cover", "close_cover"]


async def test_kaputter_rollladen_laesst_die_markise_nicht_schutzlos(A):
    await mprobe(A)
    await raus(A)

    async def kaputt(*_a):
        raise RuntimeError("Fehler")
    with patch.object(A, "_zeiten_takt", kaputt):
        A.we.boeen[12] = 60
        await A.haus.vor(minutes=2)
        await bis(A, 11, 45)
    assert (MA, "close_cover", None) in A.sp


# ---------------------------------------------------------------- Beschatten
async def test_beschatten_erst_nach_dem_probelauf(A):
    await mprobe(A)
    m = A.cfg["markisen"][0]
    with pytest.raises(ValueError, match="Probelauf"):
        await A.tun("einstellen", {"markisen": [{**m, "stufe": "beschatten"}]})
    await A.tun("markise_lauf", {"e": MA})
    await A.haus.vor(minutes=15)
    assert A.sp == [] and A.mlauf[MA][-1]["ziel"] == 100                     # schreibt nur auf
    A.we.wind(33)
    await A.haus.vor(minutes=2)
    assert A.sp == [] and A.mlauf[MA][-1]["ziel"] == 0 and A.mlauf[MA][-1]["art"] == "boe"
    A.haus.h.data[D]["wetter"].cfg["wind"] = ""
    with pytest.raises(ValueError, match="Windmesser"):
        await A.tun("einstellen", {"markisen": [{**A.cfg["markisen"][0], "stufe": "beschatten"}]})


async def freigeben(b):
    await mprobe(b)
    t = int(time.time())
    b.cfg["markisen"][0]["lauf"] = t - 15 * 86400
    b.mlauf[MA] = [{"t": t - i * 86400, "ziel": 100, "text": "", "art": "schatten"} for i in (9, 6, 3)]
    await b.tun("einstellen", {"markisen": [{**b.cfg["markisen"][0], "stufe": "beschatten"}]})


async def test_faehrt_bei_sonne_aus_und_danach_ein(A):
    await freigeben(A)
    await A.haus.vor(minutes=6)
    assert A.sp == []                                                        # erst nach zehn Minuten Sonne
    await A.haus.vor(minutes=8)
    assert A.sp == [(MA, "open_cover", None)] and liste(A)[-1]["titel"] == "Markise ausgefahren"
    e = liste(A)[-1]
    A.sonnig = False
    await A.haus.vor(minutes=20)
    assert len(A.sp) == 1
    await A.haus.vor(minutes=15)
    assert A.sp[-1] == (MA, "close_cover", None) and e["rueck"]


async def test_zuruecknehmen_und_hand(A):
    await freigeben(A)
    await A.haus.vor(minutes=14)
    r = await A.haus.h.data[D]["kern"].protokoll.zurueck(liste(A)[-1]["id"], "Test")
    assert r["text"] == "Fährt wieder ein"
    A.sp.clear()
    await A.haus.vor(minutes=30)
    assert A.sp == [] and pos(A) == 0                                        # ruht bis morgen


async def test_im_urlaub_bleibt_sie_drin(A):
    await freigeben(A)
    with patch.object(A, "urlaub_an", lambda: True):
        await A.haus.vor(minutes=20)
        assert A.sp == [] and "Urlaub" in A.snapshot()["markisen"][0]["warum"]


async def test_neustart_behaelt_alles(A):
    import json

    from custom_components.fenster_heizung.beschattung import BeschattungManager
    await freigeben(A)
    d = json.loads(json.dumps(A._daten()))
    neu = BeschattungManager(A.haus.h)
    from custom_components.fenster_heizung import beschattung_logic as L
    neu.cfg = L.sauber(d["cfg"])
    neu._markise_start(d)
    assert neu.cfg["markisen"] == A.cfg["markisen"] and neu.mlauf_stand(neu.cfg["markisen"][0])["fertig"] and neu.mwar == A.mwar


# ---------------------------------------------------------------- Außenjalousie, Urlaub, Tags, Fehler-Check
async def test_aussenjalousie_faehrt_bei_wind_hoch(A):
    await A.tun("einstellen", {"laeden": [{**x, "wind": 45 if x["e"] == K else 0} for x in A.cfg["laeden"]]})
    await geprueft(A)
    for e in (K, T):
        await A.tun("fahren", {"e": e, "ziel": 100})
    await A.haus.vor(minutes=1)
    A.sp.clear()
    A.we.wind(50)
    await A.haus.vor(minutes=2)
    assert A.sp == [(K, "open_cover", None)] and any("wegen Wind geöffnet" in e["titel"] for e in liste(A))
    assert A._hindernis(A._x(K), 0, 100, False)[1] == "wind" and A._hindernis(A._x(T), 0, 100, False) is None
    A.we.wind(5)
    await A.haus.vor(minutes=33)
    assert A._hindernis(A._x(K), 0, 100, False) is None


async def test_urlaub_faehrt_unregelmaessig(A):
    await geprueft(A)
    A.hand.clear()
    await A.tun("einstellen", {"zeiten": {**FEST, "stufe": "aus"}, "urlaub": {"stufe": "steuern"}})
    assert A.snapshot()["auto"]["noch"] == []
    with patch.object(A, "urlaub_an", lambda: True):
        s = A.snapshot()["auto"]
        t = [g["t"] for g in s["noch"]]
        assert s["urlaub"] and len(t) == 3 and len(set(t)) == 3 and all(g["grund"] == "urlaub" for g in s["noch"])      # jeder zu einer anderen Zeit
        await bis(A, 18, 40)
        assert {x[0] for x in A.sp} == {K, T, Z} and "Urlaub" in liste(A)[-1]["unter"]


async def test_urlaub_nur_zeigen(A):
    await geprueft(A)
    await A.tun("einstellen", {"zeiten": {**FEST, "stufe": "aus"}, "urlaub": {"stufe": "zeigen"}})
    with patch.object(A, "urlaub_an", lambda: True):
        await A.haus.vor(minutes=5)
        L_ = [e for e in liste(A) if e["a"] == "urlaub_zeigen"]
        assert len(L_) == 1 and "Rollladen Küche" in L_[0]["satz"] and A.sp == []


async def test_tags(A):
    tg = A.haus.h.data[D]["tags"]
    await geprueft(A)
    A.S("binary_sensor.terrasse", "on", {"device_class": "door"})
    ok, why = await tg._do("rb_zu", None)
    await A.haus.h.async_block_till_done()
    assert not ok and "Terrassentür" in why and "2 fahren" in why and T not in [x[0] for x in A.sp]
    assert (await tg._do("rb_markise", None))[0] is False
    await mprobe(A)
    await raus(A)
    assert (await tg._do("rb_markise", None))[0]
    await A.haus.h.async_block_till_done()
    assert A.sp[-1] == (MA, "close_cover", None)
    from custom_components.fenster_heizung.tags import ACTIONS
    assert not [k for k, v in ACTIONS.items() if v[0] == "rb" and "ffnen" in v[1]]                                # Karten lassen sich kopieren


async def test_fehlercheck(A):
    fc = A.haus.h.data[D]["kern"].fehlercheck if hasattr(A.haus.h.data[D]["kern"], "fehlercheck") else A.haus.h.data[D]["fehlercheck"]
    await geprueft(A, K)
    A.zahl["n"][K] = 7
    r = str(await fc.pruefen(modul="rb", gruppe="rb", kennung="zu_oft"))
    assert "7-mal" in r and "Fahrprobe fehlt" in r
    r = str(await fc.pruefen(modul="rb", gruppe="rb", kennung="markise"))
    assert "Fahrprobe fehlt" in r
    await mprobe(A, "knoepfe")
    assert "Nur Knöpfe" in str(await fc.pruefen(modul="rb", gruppe="rb", kennung="markise"))
    for k in ("faehrt_nicht", "falsche_zeit", "richtung", "hitze"):
        assert await fc.pruefen(modul="rb", gruppe="rb", kennung=k)


async def test_fahrten_werden_gezaehlt(A):
    await geprueft(A, K)
    n = A.fahrten.get(K, 0)
    await A.tun("fahren", {"e": K, "ziel": 100})
    assert A.snapshot()["laeden"][0]["fahrten"] == n + 1


# ---------------------------------------------------------------- Modul 15 und Modul 11
async def test_wartung_zaehlt_fahrten(A):
    w = A.haus.h.data[D]["wartung"]
    await geprueft(A, K)
    n0 = A.fahrten[K] if K in A.fahrten else 0
    r = await w.async_save_task({"name": "Rollladen prüfen", "every": 2, "unit": "y", "last": "2027-07-01", "cov": K, "ziel": 10})
    t = next(x for x in r["tasks"] if x["id"] == r["id"])
    assert t["stand"] == n0 and t["fahrten"] == 0 and K in [z["e"] for z in r["zaehler"]] and MA in [z["e"] for z in r["zaehler"]]
    A.fahrten[K] = n0 + 9
    await A.tun("fahren", {"e": K, "ziel": 100})
    s = await w.snapshot()
    assert s["tasks"][0]["st"] == "due" and s["tasks"][0]["voll"] and s["sum"]["due"] == 1 and w.kern_termine(True)[0]["ampel"] == "due"
    s = await w.async_done(r["id"])
    assert s["tasks"][0]["st"] == "ok" and s["tasks"][0]["fahrten"] == 0
    assert (await w.async_undo(r["id"]))["tasks"][0]["st"] == "due"


async def test_hand_am_schalter_zaehlt_als_fahrt(A):
    await geprueft(A, K)
    n = A.fahrten.get(K, 0)
    await A.haus.vor(minutes=3)
    A.S(K, "closed", {**A.haus.h.states.get(K).attributes, "current_position": 0})
    await A.haus.vor(minutes=2)
    assert A.fahrten.get(K, 0) == n + 1
    await mprobe(A)
    m = A.fahrten.get(MA, 0)
    await raus(A)
    assert A.fahrten[MA] == m + 1


async def test_abfahrt_pruefung_nennt_rolllaeden_und_markise(A):
    s = A.haus.h.data[D]["sicherheit"]
    await geprueft(A)
    await mprobe(A, "knoepfe")
    await raus(A)
    await A.tun("fahren", {"e": K, "ziel": 100})
    await A.haus.vor(minutes=2)
    assert s.depart_open() == []                                            # ab Werk aus
    s.cfg["depart"]["rb"] = True
    o = {x["id"]: x["name"] for x in s.depart_open()}
    assert "draußen" in o[MA] and K not in o and "oben" in o[Z]
    s.cfg["depart"]["ents"] = [Z]
    assert [x["id"] for x in s.depart_open()].count(Z) <= 1


async def test_eigenes_haus_speichern_und_umziehen(A):
    H = {"dach": "walm", "etagen": 2, "schraeg": False, "teile": [{"id": "a", "art": "tuer", "w": "W", "et": 0, "x": 40, "e": K}, {"id": "m", "art": "markise", "w": "O", "et": 0, "x": 50, "b": 4, "e": MA}, {"id": "l", "art": "fenster", "w": "N", "et": 2, "x": 50, "e": ""}]}
    await A.tun("einstellen", {"haus": H})
    s = A.snapshot()
    x = next(y for y in s["laeden"] if y["e"] == K)
    assert x["richtung"] == "W" and x["tuer"] and s["markisen"][0]["seite"] == "O" and len(s["cfg"]["haus"]["teile"]) == 3 and set(s["sonne"]["richt"]) >= {"SW", "NO", "S"}
    await A.tun("einstellen", {"laeden": [{**y, "seite": "S"} if y["e"] == K else y for y in A.cfg["laeden"]]})
    assert next(t for t in A.cfg["haus"]["teile"] if t["e"] == K)["w"] == "S"                      # in den Einstellungen geändert: das Fenster zieht um
    await A.tun("einstellen", {"laeden": [y for y in A.cfg["laeden"] if y["e"] != K]})
    assert next(t for t in A.cfg["haus"]["teile"] if t["id"] == "a")["e"] == ""                    # Rollladen abgewählt: das Fenster bleibt
    import json

    from custom_components.fenster_heizung import beschattung_logic as L
    assert L.sauber(json.loads(json.dumps(A._daten()))["cfg"])["haus"] == A.cfg["haus"]


async def test_mondbahn_fuer_den_ort(A):
    m = A.snapshot()["mond"]
    assert m["breite"] == 51.2 and len(m["bahn"]) == 181 and A.snapshot()["mond"]["bahn"] is m["bahn"]      # je Tag nur einmal gerechnet
    await A.haus.h.config.async_update(latitude=-33.9, longitude=151.2)
    n = A.snapshot()["mond"]
    assert n["breite"] == -33.9 and n["bahn"] != m["bahn"]


async def test_senkrechtmarkise_an_der_ueberdachung(A):  # noqa: F811
    await mprobe(A)
    t = lambda i, art, **k: {"id": i, "art": art, "w": "S", "et": 0, "x": 50, "e": "", **k}  # noqa: E731
    H = {"dach": "sattel", "first": "OW", "etagen": 1, "breit": 11, "tief": 9, "teile": [t("d", "ueberdachung", b=5, ti=3), t("m", "markise", e=MA, typ="senk", an="d", wo="links")]}
    await A.tun("einstellen", {"haus": H})
    m = A.snapshot()["markisen"][0]
    assert (m["typ"], m["seite"], m["sonne"], m["stufe"]) == ("senk", "W", False, "schuetzen")               # am Vormittag scheint keine Sonne nach Westen
    await A.tun("einstellen", {"markisen": [{**A.cfg["markisen"][0], "seite": "N", "typ": ""}]})
    assert (A.cfg["markisen"][0]["typ"], A.cfg["markisen"][0]["seite"]) == ("senk", "W")
    await raus(A)
    A.we.wind(45)
    await A.haus.vor(minutes=2)
    assert pos(A) == 0                                                                                       # der Windschutz gilt für jede Bauart
