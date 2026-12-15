"""Tests für den KEBA-Adapter (Modul 8) ohne Home Assistant und ohne Netz.

Ausführen: python3 -m pytest tests/test_keba.py  oder  python3 tests/test_keba.py
Die Antworten entsprechen dem Aufbau von „report 1/2/3“ laut KEBA-UDP-Handbuch (P30 c-/x-Serie).
"""
from __future__ import annotations

import asyncio
import importlib.util
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"


def _mod(name: str):
    key = f"fh_{name}"
    if key in sys.modules:
        return sys.modules[key]
    spec = importlib.util.spec_from_file_location(key, ROOT / f"{name}.py")
    m = importlib.util.module_from_spec(spec)
    sys.modules[key] = m
    spec.loader.exec_module(m)
    return m


A = _mod("wallbox_adapter")
C = _mod("wallbox_calc")

R1 = {"ID": "1", "Product": "KC-P30-ES240022-E0R", "Serial": "22451937", "Firmware": "P30 v 3.10.57 (210615-111111)"}


def r2(state=2, plug=7, ena=1, sys_=1, user=16000, hw=32000):
    return {"ID": "2", "State": state, "Error1": 0, "Error2": 0, "Plug": plug, "Enable sys": sys_, "Enable user": ena,
            "Max curr": user, "Curr HW": hw, "Curr user": user, "Curr FS": 0, "Tmo FS": 0, "Serial": "22451937"}


def r3(p_mw=0, i=(0, 0, 0), e_pres=0, e_tot=48120000):
    return {"ID": "3", "U1": 230, "U2": 231, "U3": 229, "I1": i[0], "I2": i[1], "I3": i[2], "P": p_mw, "PF": 999,
            "E pres": e_pres, "E total": e_tot, "Serial": "22451937"}


W3 = {"kind": "keba", "name": "", "ph": 3}


def test_charging():
    v = A.keba_view(R1, r2(state=3, user=11000), r3(p_mw=7_400_000, i=(10700, 10700, 10700), e_pres=52000), W3)
    i, cur = v["info"], v["cur"]
    assert i["car"] == 2 and i["power"] == 7400.0 and i["phases"] == 3 and i["cur"] == 10.7
    assert i["session_wh"] == 5200.0 and i["total_wh"] == 4812000.0 and i["ama"] == 32
    assert i["type"] == "KC-P30-ES240022-E0R" and i["kind"] == "keba" and i["ctrl"] is True and i["blocked"] is False
    assert cur == {"frc": 2, "amp": 11, "psm": 2}


def test_blocked_after_outage():
    """Der Fall aus der Nutzerfrage: angesteckt, Freigabe aus – bleibt nach Neustart so."""
    v = A.keba_view(R1, r2(state=5, ena=0, sys_=0), r3(), W3)
    assert v["info"]["blocked"] is True and v["info"]["car"] == 3 and v["cur"]["frc"] == 1


def test_states():
    assert A.keba_view(R1, r2(plug=1), r3(), W3)["info"]["car"] == 1          # nur Kabel an der Wallbox
    assert A.keba_view(R1, r2(plug=0, ena=0), r3(), W3)["info"]["blocked"] is False  # nichts angesteckt: kein Hinweis
    assert A.keba_view(R1, r2(state=4), r3(), W3)["info"]["car"] == 5         # Fehler
    assert A.keba_view(R1, r2(state=2), r3(e_pres=25000), W3)["info"]["car"] == 4  # frei, nimmt nichts mehr: fertig
    assert A.keba_view(R1, r2(state=2), r3(e_pres=0), W3)["info"]["car"] == 3      # frei, noch nichts geladen: wartet
    assert A.keba_view(R1, r2(), r3(), {**W3, "ph": 1})["cur"]["psm"] == 1


def test_cmds():
    assert A.keba_cmds({"frc": 1}, 16) == ["ena 0"]
    assert A.keba_cmds({"frc": 2, "amp": 10}, 16) == ["curr 10000", "ena 1"]
    assert A.keba_cmds({"frc": 0}, 16) == ["curr 16000", "ena 1"]       # neutral: frei mit vollem Strom
    assert A.keba_cmds({"amp": 4}, 16) == ["curr 6000"]                 # nie unter 6 A
    assert A.keba_cmds({"frc": 1, "amp": 10}, 16) == ["ena 0"]          # beim Stoppen keinen Strom setzen


class Fake:
    def __init__(self):
        self.sent, self.ena = [], 0

    async def report(self, n):
        return {1: R1, 2: r2(ena=self.ena, state=3 if self.ena else 5), 3: r3()}[n]

    async def send(self, c):
        self.sent.append(c)
        if c.startswith("ena"):
            self.ena = int(c.split()[1])
        return "TCH-ERR" if c == "curr 99000" else "TCH-OK :done"


def test_adapter():
    f = Fake()
    ad = A.KebaAdapter(f, W3)
    assert asyncio.run(ad.read())["cur"]["frc"] == 1
    asyncio.run(ad.set({"frc": 2, "amp": 12}, 16))
    assert f.sent == ["curr 12000", "ena 1"]
    assert asyncio.run(ad.read())["cur"]["frc"] == 2
    f2 = Fake()
    f2.send = lambda c: asyncio.sleep(0, "TCH-ERR")
    try:
        asyncio.run(A.KebaAdapter(f2, W3).set({"frc": 1}, 16))
        raise AssertionError("TCH-ERR muss gemeldet werden")
    except A.WallboxError:
        pass


def test_manual_change_grace():
    # 20 s nach eigenem Befehl: noch keine Handumstellung; nach 40 s schon
    assert A.manual_change({"frc": 2}, {"frc": 1}, "keba", 1000.0, 1020.0) is False
    assert A.manual_change({"frc": 2}, {"frc": 1}, "keba", 1000.0, 1040.0) is True


def test_config():
    w = C.clean_wbx({"kind": "keba", "ph": 1})
    assert w["kind"] == "keba" and w["ph"] == 1
    assert C.wbx_ready({"wbx": w, "ip": "192.168.1.57"}) is True
    assert C.wbx_ready({"wbx": w, "ip": ""}) is False


def test_known_names_ohne_keba():
    n = A.known_names()
    assert "KEBA KeContact" not in n and "Easee" in n and n == sorted(n, key=str.lower)
    assert len(n) == len(set(n)) and "go-e (über HA)" in n


if __name__ == "__main__":
    for k, fn in list(globals().items()):
        if k.startswith("test_"):
            fn()
    print("ok")
