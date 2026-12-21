"""Hotfix 2026.12.2.7 (in next2 übernommen): Der Hinweis auf fehlende Messräume erklärt seine Knöpfe, neu „Nicht mehr fragen“."""
from __future__ import annotations

import pathlib
import re
import sys

import pytest

pytest.importorskip("playwright.sync_api")
from playwright.sync_api import sync_playwright  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "ui"))
import umgebung as U  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[1]


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(args=["--no-sandbox"])
        except Exception as e:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {e}")
        yield b
        b.close()


def test_backend_merkt_nicht_mehr_fragen():
    a = (ROOT / "custom_components" / "fenster_heizung" / "api.py").read_text(encoding="utf-8")
    assert '"fenster_heizung/mess_rescue_ignore"' in a and re.search(r"ws_mess_rescue, ws_mess_rescue_ignore,", a)
    assert 'have |= hass.data.get(DOMAIN, {}).get("mess_ignore") or set()' in a          # ignorierte Räume gelten nicht als fehlend
    assert '"ids": [m["id"] for m in r["mess"]]' in a


def test_hinweis_erklaert_knoepfe_und_fragt_nicht_mehr(browser):
    ctx, pg, fehler = U.neue_seite(browser, "imac")
    r = pg.evaluate("""async () => {
      const calls = []; const h = el._hass; el._hass = Object.assign({}, h, { callWS: async (m) => { calls.push(m); return m.type === 'fenster_heizung/mess_rescue_get' ? { names: [] } : { ok: true }; } });
      el._msRes = { ts: Date.now(), ids: ['m1', 'm2'], names: ['Keller', 'Dachboden'] };
      const box = document.createElement('div'); box.innerHTML = el._msRescueBox();
      const knoepfe = [...box.querySelectorAll('.msopts button')].map((b) => [b.dataset.act, b.textContent.trim()]);
      const texte = [...box.querySelectorAll('.msopts span')].map((s) => s.textContent);
      el._msAct('msxrescuenever'); await new Promise((r) => setTimeout(r, 50));
      return { titel: box.querySelector('.mshead b').textContent, knoepfe, texte, calls, res: el._msRes };
    }""")
    assert r["titel"] == "2 Messräume fehlen"
    assert r["knoepfe"] == [["msxrescue", "Zurückholen"], ["msxrescueno", "Später"], ["msxrescuenever", "Nicht mehr fragen"]]
    assert all(len(t) > 20 for t in r["texte"]) and "diese 2 Räume" in r["texte"][2]
    assert r["calls"][0] == {"type": "fenster_heizung/mess_rescue_ignore", "ids": ["m1", "m2"]}
    assert r["calls"][1]["type"] == "fenster_heizung/mess_rescue_get" and r["res"] is None   # danach neu geladen: kein Hinweis mehr
    assert not fehler, fehler
    ctx.close()
