"""Modul 8, Schritt 1: Speichern im Betrieb, Schutz nach Umstellen von Hand, Schutz ohne Messwert und je Phase, Kosten bei Festpreis."""
from __future__ import annotations

import sys
import types

import pytest
import test_wallbox_sim as S

W, C = S.W, sys.modules["fh8sim.wallbox_calc"]
NOW = [{"id": "v1", "name": "BYD", "ids": [], "mode": "now", "limit": 80, "plug": "last", "ent": {"soc": "sensor.byd_soc"}, "cap": 43}]


def _w(hass, eid, v, unit="W"):
    hass.states.set(eid, v, {"unit_of_measurement": unit})


def _haus(hass, preis=None):
    hass.data.setdefault("fenster_heizung", {})["haus"] = types.SimpleNamespace(
        ready=True, data={"energy": {"ent": {"grid": "sensor.netz", "pv": "sensor.pv"}, "sign": "import"}, "price": preis or {}, "soc": ""})
    _w(hass, "sensor.netz", 500)
    _w(hass, "sensor.pv", 0)


def _laedt(**cfg):
    m, box, hass = S.make(vehicles=[dict(v) for v in NOW], **cfg)
    _haus(hass)
    S.tick(m)
    box.plug()
    S.tick(m, 4)
    assert box.car == 2 and box.amp == 16
    return m, box, hass


def _von_hand(m, box, amp=14):
    box.amp = amp
    S.tick(m, 2)
    assert m.want["state"] == "pausiert" and box.amp == amp, "ohne Anlass bleibt die Einstellung von Hand"


# ---------- Schutz nach Umstellen von Hand

def test_hand_ladelimit_gilt_weiter():
    m, box, hass = _laedt()
    _von_hand(m, box)
    hass.states.set("sensor.byd_soc", 81)
    S.tick(m, 2)
    assert box.frc == 1 and m.want["state"] == "limit"
    S.tick(m, 30)
    assert box.frc == 1, "kein Hin und Her während der Pause"


def test_hand_paragraf_14a_und_danach_wieder_wie_von_hand():
    m, box, hass = _laedt(dim={"on": True, "ent": "binary_sensor.d", "kw": 4.2})
    hass.states.set("binary_sensor.d", "off")
    _von_hand(m, box)
    hass.states.set("binary_sensor.d", "on")
    S.tick(m, 3)
    assert box.amp == 6 and m.want["state"] == "gedimmt"
    hass.states.set("binary_sensor.d", "off")
    S.tick(m, 2)
    assert box.amp == 14, "danach gilt wieder der Wert von Hand, nicht der alte"


def test_hand_hausanschluss_pausiert_und_laedt_weiter():
    m, box, hass = _laedt(guard={"on": True, "maxA": 35})
    _von_hand(m, box)
    _w(hass, "sensor.netz", 33 * 690 + 14 * 690)
    S.tick(m, 1)
    assert box.frc == 1
    _w(hass, "sensor.netz", 3000)
    S.tick(m, 3)
    assert box.frc == 2 and box.amp == 14 and box.car == 2


def test_hand_gestoppt_bleibt_gestoppt():
    m, box, hass = _laedt(guard={"on": True, "maxA": 35})
    n = len(box.sets)
    box.frc = 1
    S.tick(m, 20)
    assert box.frc == 1 and len(box.sets) == n and m.want["state"] == "pausiert"


def test_zweite_umstellung_waehrend_der_pause():
    m, box, hass = _laedt()
    _von_hand(m, box, 14)
    box.amp = 9
    S.tick(m, 5)
    assert box.amp == 9


def test_neutral_gestellt_loest_keinen_befehl_aus():
    m, box, hass = _laedt(guard={"on": True, "maxA": 35})
    n = len(box.sets)
    box.frc = 0
    S.tick(m, 10)
    assert box.frc == 0 and len(box.sets) == n


def test_nach_der_pause_regelt_es_wieder():
    m, box, hass = _laedt()
    _von_hand(m, box)
    S.tick(m, 185)
    assert box.amp == 16 and m.want["state"] == "voll" and m._hand is None


# ---------- Hausanschluss ohne Messwert

def test_ohne_messwert_erst_eine_minute_dann_mindeststrom_und_meldung():
    m, box, hass = _laedt(guard={"on": True, "maxA": 35})
    hass.states.set("sensor.netz", "unavailable")
    S.tick(m, 4)
    assert box.amp == 16, "ein kurzer Aussetzer bremst nicht"
    S.tick(m, 4)
    assert box.amp == 6 and box.frc == 2 and m.guard["blind"]
    S.tick(m, 60)
    notes = [c for c in hass.services.calls if c[0] == "notify" and "ohne Messwert" in c[2]["title"]]
    assert len(notes) == 1
    _w(hass, "sensor.netz", 5000)
    S.tick(m, 2)
    assert box.amp == 16 and not m.guard.get("blind")


def test_ohne_schutz_bleibt_alles_wie_bisher():
    m, box, hass = _laedt()
    hass.states.set("sensor.netz", "unavailable")
    S.tick(m, 40)
    assert box.amp == 16 and m.guard is None


# ---------- je Phase

def _phasen(hass, *a, unit="A"):
    for i, v in enumerate(a):
        _w(hass, f"sensor.l{i + 1}", v, unit)


PH = {"on": True, "maxA": 35, "ph": ["sensor.l1", "sensor.l2", "sensor.l3"]}


def test_staerkste_phase_zaehlt():
    m, box, hass = _laedt()
    m.cfg = W.clean_wb({**m.cfg, "guard": PH})
    _phasen(hass, 27 + 16, 16, 16)  # Herd auf L1, Wallbox dreiphasig mit 16 A
    S.tick(m)
    assert box.amp == 8 and m.guard["house_a"] == 27.0


def test_phasen_in_watt_mit_vorzeichen_und_ausfall():
    m, box, hass = _laedt()
    m.cfg = W.clean_wb({**m.cfg, "guard": PH})
    _phasen(hass, 2.3, 1.15, -4, unit="kW")
    assert m._phase_amps(m.cfg["guard"]) == [10.0, 5.0, pytest.approx(-17.39, abs=.01)]
    hass.states.set("sensor.l2", "unknown")
    assert m._guard_read(m.cfg["guard"], 0) is None


def test_einphasiges_auto_und_wechsel_auf_drei_phasen():
    g = {"maxA": 35}
    assert C.guard_phases(g, [30, 3, 3], 2300, 1, 1)["allowed_a"] == 15
    assert C.guard_phases(g, [30, 3, 3], 2300, 1, 3)["allowed_a"] == 5
    assert C.guard_phases(g, [5, 5, 5], 0, None, 3)["allowed_a"] == 30


def test_phasen_einstellung_wird_geprueft():
    assert C.clean_wb({})["guard"]["ph"] == ["", "", ""]
    assert C.clean_wb({"guard": {"ph": ["sensor.a", "<x>", None, "sensor.z"]}})["guard"]["ph"] == ["sensor.a", "", ""]


# ---------- Kosten und Speichern

def test_festpreis_in_der_statistik_aber_nicht_in_der_regelung(monkeypatch):
    m, box, hass = _laedt(priceOn=True, priceMax=40)
    monkeypatch.setattr(m, "_preisdienst", lambda now: {"ct": 32.0, "src": "haus"})
    m._st["days"].clear()
    _w(hass, "sensor.netz", 11500)
    S.tick(m, 360)
    d = next(iter(m._st["days"].values()))
    assert d["grid"] == pytest.approx(11.04, abs=.1) and d["cost"] == pytest.approx(d["grid"] * .32, abs=.01)
    assert m._price_now(S.CLOCK[0]) is None


class _Spaet(S._Store):
    """Wie Home Assistant: Ein neuer späterer Termin verschiebt den vorgemerkten nach hinten."""
    when = None
    writes = 0

    def async_delay_save(self, fn, delay=0):
        self.fn, self.when = fn, S.CLOCK[0].timestamp() + delay

    def lauf(self):
        if self.when is not None and S.CLOCK[0].timestamp() >= self.when:
            self.writes, self.when, self.last = self.writes + 1, None, S.CLOCK[0].timestamp()


def test_statistik_wird_beim_laden_jede_minute_gespeichert():
    m, box, hass = S.make(vehicles=[dict(v) for v in NOW])
    st = m._st_store = _Spaet(hass, 1, "x")
    S.tick(m)
    box.plug()
    gap = 0
    for i in range(180):
        S.tick(m)
        st.lauf()
        if i > 12:
            gap = max(gap, S.CLOCK[0].timestamp() - st.last)
    assert st.writes >= 25 and gap <= 60
    box.unplug()
    S.tick(m)
    assert st.when - S.CLOCK[0].timestamp() <= 1, "nach der Ladung sofort"
    n = st.writes
    for _ in range(360):
        S.tick(m)
        st.lauf()
    assert st.writes - n <= 6, "ohne Ladung wird selten geschrieben"
