"""Modul 8: Preissperre (2026.11.5.6). Ausführen: python3 -m pytest tests/test_preissperre.py"""
from datetime import timedelta

from test_wallbox import C, P, NOW, cfg


def _run(c, surplus=0, locked=True, car=3, mem=None, soc=None, price=92, now=NOW):
    m = mem if mem is not None else {"above_since": None, "below_since": None, "ph_change_ts": None}
    return C.decide(c, {"car": car, "surplus_w": surplus, "soc": soc, "bat_ok": True, "price_ct": price, "cur_ph": None, "locked": locked}, m, 1000.0, now)


def test_settings_default_and_limits():
    assert C.clean_wb({})["priceLock"] is False and C.clean_wb({})["priceLockPlan"] is False
    assert C.clean_wb({"priceLockMax": 999})["priceLockMax"] == 200


def test_state():
    c = cfg(priceLock=True, priceLockMax=50)
    assert C.price_lock(c, 92) == "locked" and C.price_lock(c, 50) == "" and C.price_lock(c, None) == "noprice"
    assert C.price_lock(c, 92, True) == "free" and C.price_lock(cfg(), 92) == ""


def test_minpv_no_grid_but_sun():
    c = cfg(mode="minpv", priceLock=True, onMin=0)
    assert _run(c)["frc"] == 1
    assert _run(c, locked=False)["frc"] == 2
    r = _run(c, surplus=5000)
    assert r["frc"] == 2 and r["amp"] * 230 * r["ph"] <= 5000


def test_no_run_on_from_grid():
    assert _run(cfg(mode="pv", offMin=5), car=2)["frc"] == 1
    assert _run(cfg(mode="pv", offMin=5), car=2, locked=False)["frc"] == 2


def test_full_is_never_locked_by_controller_input():
    assert _run(cfg(mode="now"), locked=False)["frc"] == 2


def test_cheap_rule_loses_against_lock():
    assert _run(cfg(mode="pv", priceOn=True, priceMax=80, priceLockMax=50), price=70)["frc"] == 1


def test_departure_warns_or_breaks():
    kw = dict(mode="pv", plan=True, planSoc=80, planTime="13:00", cap=60)
    r = _run(cfg(**kw), soc=20)
    assert r["frc"] == 1 and r["lock_due"]
    assert _run(cfg(priceLockPlan=True, **kw), soc=20)["frc"] == 2


def test_planner_skips_expensive_slots():
    slots = [{"t": NOW + timedelta(hours=i), "h": 1.0, "pv": 0.0, "price": p, "level": None} for i, p in enumerate((92, 40, 92, 30))]
    o = {"strat": "price", "target": 80, "soc": 20, "cap": 60, "until": "16:00", "pmax": 11.0, "minkw": 1.4, "rank": "price", "lock": 50}
    R = P.plan_calc(slots, NOW, o)
    assert sorted(R["sel"]) == [1, 3] and R["left"] > 0
    assert len(P.plan_calc(slots, NOW, {**o, "lock": None})["sel"]) == 4


def test_controller_end_to_end():
    import test_wallbox_sim as S
    m, box, hass = S.make(priceLock=True, priceLockMax=50, mode="minpv", vehicles=[{"id": "v1", "name": "BYD", "ids": [4], "mode": "minpv", "limit": 80, "plug": "last"}])
    price = [92.0]
    m._price_now = lambda now: price[0]
    box.plug(card=4)
    S.tick(m, 4)
    assert box.frc == 1 and m.want["lock"]["st"] == "locked" and m.want["lock"]["btn"]
    S.run(m.async_quick("unlock"))
    S.tick(m, 2)
    assert box.frc == 2 and m.want["lock"]["st"] == "free"
    box.unplug(); S.tick(m, 2); box.plug(card=4); S.tick(m, 3)
    assert box.frc == 1 and m.want["lock"]["st"] == "locked"  # nach dem Abstecken wieder gesperrt
    S.run(m.async_quick("h1")); S.tick(m, 2)
    assert box.frc == 2 and m.want["lock"]["st"] == "over"
    S.run(m.async_quick(""))
    price[0] = 30.0; S.tick(m, 3)
    assert box.frc == 2 and "lock" not in m.want
    price[0] = None; S.tick(m, 2)
    assert box.frc == 2 and m.want["lock"]["st"] == "noprice"


def test_controller_planning():
    import test_wallbox_sim as S
    for brk, frc in ((False, 1), (True, 2)):
        m, box, hass = S.make(priceLock=True, priceLockMax=50, priceLockPlan=brk)
        m.cfg["vehicles"][0]["limit"] = 90
        m.cfg["vehicles"][0]["dep"].update(on=True, soc=90, time="21:00")
        m._price_now = lambda now: 92.0
        now = S.CLOCK[0]
        slots = [{"t": now.replace(minute=0, second=0) + S.timedelta(hours=i), "h": 1.0, "pv": 0.0, "price": 92.0, "level": None, "est": False} for i in range(12)]
        async def fc(*a, **k):
            m._slots = slots
        m.forecast = fc
        m._slots = slots
        box.plug(card=4)
        S.tick(m, 4)
        assert box.frc == frc, (brk, m.want)
        if not brk:
            assert "voraussichtlich" in m.want["lock"]["warn"]
