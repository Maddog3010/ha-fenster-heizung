"""Modul 23 · Musik v0.1: Datenbank, Testton, Schlüssel, Lautsprecher, Prüfung und Einbindung – ohne Home Assistant.
Ausführen: python3 -m pytest tests/test_musik.py"""
from __future__ import annotations

import importlib.util
import json
import pathlib
import re
import struct
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung"
_spec = importlib.util.spec_from_file_location("fh_musik_logic", ROOT / "musik_logic.py")
M = importlib.util.module_from_spec(_spec)
sys.modules["fh_musik_logic"] = M
_spec.loader.exec_module(M)

PANEL = ((ROOT / "frontend" / "panel.js").read_text(encoding="utf-8") + "".join(x.read_text(encoding="utf-8") for x in sorted((ROOT / "frontend" / "lazy").glob("*.js"))))
BACKEND = (ROOT / "frontend" / "musik-backend.js").read_text(encoding="utf-8")


def test_datenbank_schema(tmp_path):
    con = M.db_open(str(tmp_path / "musik.db"))
    assert M.db_schema(con) == M.SCHEMA_VERSION
    z = M.db_zahlen(con)
    assert set(z) == set(M.TABELLEN) and all(v == 0 for v in z.values())
    con.close()
    con = M.db_open(str(tmp_path / "musik.db"))  # zweites Öffnen ändert nichts
    assert M.db_schema(con) == M.SCHEMA_VERSION
    con.close()


def test_ereignisse_begrenzt(tmp_path):
    con = M.db_open(str(tmp_path / "musik.db"))
    for i in range(M.MAX_EVENTS + 30):
        M.db_ereignis(con, "test", f"Nr {i}", zeit=1000 + i)
    assert M.db_zahlen(con)["ereignisse"] == M.MAX_EVENTS
    ev = M.db_ereignisse(con, 3)
    assert [e["text"] for e in ev] == [f"Nr {M.MAX_EVENTS + 29}", f"Nr {M.MAX_EVENTS + 28}", f"Nr {M.MAX_EVENTS + 27}"]
    con.close()


def test_testton_ist_gueltiges_wav():
    w = M.testton_wav()
    assert w[:4] == b"RIFF" and w[8:12] == b"WAVE" and w[36:40] == b"data"
    size = struct.unpack("<I", w[40:44])[0]
    assert size == len(w) - 44 == int(44100 * 1.6) * 2
    rate, = struct.unpack("<I", w[24:28])
    assert rate == 44100
    peak = max(abs(struct.unpack("<h", w[i:i + 2])[0]) for i in range(44, len(w), 200))
    assert 3000 < peak < 32767  # hörbar, aber nicht übersteuert


def test_schluessel_verfallen():
    t = [100.0]
    s = M.Schluessel(ttl=10, uhr=lambda: t[0])
    k = s.neu("testton")
    assert s.pruefen(k) == "testton"
    assert s.pruefen("falsch") is None and s.pruefen("") is None
    t[0] = 111
    assert s.pruefen(k) is None
    s.neu("a"); t[0] = 200; s.neu("b")
    assert len(s) == 1  # alte Schlüssel werden beim Anlegen aufgeräumt


def test_lautsprecher_treiber():
    states = [
        {"entity_id": "media_player.wohnzimmer", "state": "idle", "name": "Wohnzimmer", "features": 512 | 4},
        {"entity_id": "media_player.homepod", "state": "unavailable", "name": "HomePod", "features": 512},
        {"entity_id": "media_player.tv", "state": "off", "name": "TV", "features": 1},
        {"entity_id": "light.x", "state": "on", "name": "x"},
    ]
    plat = {"media_player.wohnzimmer": "sonos", "media_player.homepod": "apple_tv"}
    L = M.lautsprecher_liste(states, plat.get)
    assert [x["name"] for x in L] == ["HomePod", "TV", "Wohnzimmer"]
    hp, tv, wz = L
    assert wz["treiber"] == "sonos" and wz["url_ok"] and wz["online"]
    assert hp["treiber"] == "airplay" and hp["baustufe"] == "v0.3" and not hp["online"]
    assert tv["treiber"] == "allgemein" and not tv["url_ok"]


def test_airplay_eintrag():
    g = M.airplay_geraet("A4B1C2D3E4F5@Küche HomePod._raop._tcp.local.", {b"am": b"AudioAccessory5,1", b"ft": b"0x4A7FDFD5,0xBC177FDE"}, "192.168.1.20")
    assert g == {"name": "Küche HomePod", "host": "192.168.1.20", "modell": "AudioAccessory5,1", "airplay2": True}
    g1 = M.airplay_geraet("001122334455@AirPort Express._raop._tcp.local.", {"am": "AirPort10,115", "ft": "0x77"}, None)
    assert g1["name"] == "AirPort Express" and g1["airplay2"] is False and g1["host"] == ""
    g2 = M.airplay_geraet("Denon Home 150._raop._tcp.local.", {"am": "Denon", "ft": "0x0,0x40"}, "10.0.0.9")  # Bit 38 → AirPlay 2
    assert g2["airplay2"] is True


def test_pruefung():
    lsp = M.lautsprecher_liste([{"entity_id": "media_player.a", "state": "idle", "name": "A", "features": 512}, {"entity_id": "media_player.b", "state": "unavailable", "name": "B"}], lambda e: None)
    r = M.pruefung(True, M.SCHEMA_VERSION, lsp, "http://192.168.1.5:8123", None)
    assert r[0]["k"] == "ok" and r[1]["k"] == "ok" and "1 von 2" in r[2]["t"]
    assert any(x["t"].startswith("Offline: B") for x in r)
    assert M.pruefung(False, 0, [], "", [])[0]["k"] == "bad"
    assert M.pruefung(True, 1, [], "", [])[1]["k"] == "warn"


def test_backend_modul_an():
    src = (ROOT / "wasser.py").read_text(encoding="utf-8")
    assert '"mk": bool(on.get("mk", False))' in src  # bleibt beim Speichern erhalten, ab Werk aus
    assert "async_register_musik_api" in (ROOT / "__init__.py").read_text(encoding="utf-8")
    assert "async_sync_panel" in (ROOT / "api.py").read_text(encoding="utf-8")
    man = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    assert "zeroconf" in man.get("after_dependencies", [])


def test_nur_im_tablet():
    assert 'const MOD_MK = { id: "mk", n: 23' in PANEL and "tablet: true" in PANEL
    assert "if (s.on.mk === true && ((this._tmOn && this._tmOn()) || (this._n2MkAn && this._n2MkAn()))) rest.push(MOD_MK);" in PANEL   # Tablet-Modus oder Schablone (next2 N4.15)
    assert re.search(r"static TM2_TABS = \{ .*?mk: \[\[\"now\", \"Jetzt\"\], \[\"pre\", \"Vorschau\"\], \[\"plan\", \"Fahrplan\"\]\]", PANEL)
    assert 'mk: { P: () => MK_PINS' in PANEL and "_tm2MkTiles(" in PANEL
    assert 'data-act="tmmk"' in PANEL or "\"tmmk\"" in PANEL
    assert 'const MK_BACKEND = "/strom-waerme-musik";' in PANEL


def test_vorschau_bilder_und_version():
    for k in "abcd":
        assert f'img: "mk-{k}.jpg"' in PANEL
        assert (ROOT / "frontend" / "img" / f"mk-{k}.jpg").exists()
    m = re.search(r'  mk: \{ v: "([\d.]+)", b: (\d+)', PANEL)
    assert m and m.group(1) == "0.1" and m.group(2) == "1"


def test_backend_seite():
    assert 'customElements.define("sw-musik-backend"' in BACKEND
    for t in ("fenster_heizung/musik_status", "fenster_heizung/musik_testton", "fenster_heizung/musik_airplay"):
        assert t in BACKEND
    src = (ROOT / "musik.py").read_text(encoding="utf-8")
    assert 'webcomponent_name="sw-musik-backend"' in src and "require_admin=True" in src and "requires_auth = False" in src
