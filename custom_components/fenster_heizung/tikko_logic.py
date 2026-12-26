"""Tikko im Tablet-Modus: reine Logik (ohne Home Assistant), damit sie sich einfach prüfen lässt.

Tikko ist das Ticketsystem der Familie (eigener Server im Heimnetz). Das Wandtablet zeigt es unter „Mehr“.
Der Zugangsschlüssel liegt nur hier im Home Assistant und geht nie an den Browser.
"""
from __future__ import annotations

import re
from typing import Any

URL_RE = re.compile(r"^https?://[A-Za-z0-9.\-\[\]]+(:\d{1,5})?$")
KEY_RE = re.compile(r"^tk_[A-Za-z0-9_-]{20,80}$")
TOKEN_RE = re.compile(r"^[A-Za-z0-9_-]{10,100}$")
CODE_RE = re.compile(r"^[0-9a-f]{4,6}(-[0-9a-f]{1,6}){0,6}$")   # Symbol-Code wie in Tikko: 1f527, 1f468-200d-1f9b0
BILD_MAX_STUECK = 24
KIND_S = (15, 600)
ELTERN_S = (15, 600)
ACTIONS = ("stand", "anmelden", "liste", "aktion", "abmelden")
ITEM_ACTIONS = ("nehmen", "start", "fertig", "schritt", "passt", "nochmal")
MIN_VERSION = (3, 1)


class TikkoFehler(Exception):
    """Fehler mit Text, den man dem Menschen am Tablet zeigen kann."""


def default_cfg() -> dict[str, Any]:
    return {"url": "", "key": "", "an": True, "zaehler": True, "bilder3d": True, "kind_s": 45, "eltern_s": 60}


def _int(v: Any, lo: int, hi: int, default: int) -> int:
    if isinstance(v, bool) or not isinstance(v, int) or not lo <= v <= hi:
        return default
    return v


def clean_cfg(raw: Any, old: dict[str, Any] | None = None) -> dict[str, Any]:
    """Prüft eine Eingabe. Ein leeres Schlüsselfeld lässt den bisherigen Schlüssel stehen."""
    base = {**default_cfg(), **(old or {})}
    if not isinstance(raw, dict):
        return base
    out = dict(base)
    if "url" in raw:
        u = raw["url"].strip().rstrip("/") if isinstance(raw["url"], str) else ""
        if u and not URL_RE.fullmatch(u):
            raise TikkoFehler("Die Adresse sieht nicht richtig aus. Zum Beispiel: http://192.168.2.232:8080")
        out["url"] = u
    if isinstance(raw.get("key"), str) and raw["key"].strip():
        k = raw["key"].strip()
        if not KEY_RE.fullmatch(k):
            raise TikkoFehler("Der Schlüssel sieht nicht richtig aus. Er beginnt mit „tk_“ und kommt aus Tikko unter Einstellungen → Tickets aus Home Assistant.")
        out["key"] = k
    if "an" in raw:
        out["an"] = raw["an"] is True
    if "zaehler" in raw:
        out["zaehler"] = raw["zaehler"] is True
    if "bilder3d" in raw:
        out["bilder3d"] = raw["bilder3d"] is True
    if "kind_s" in raw:
        out["kind_s"] = _int(raw["kind_s"], *KIND_S, base["kind_s"])
    if "eltern_s" in raw:
        out["eltern_s"] = _int(raw["eltern_s"], *ELTERN_S, base["eltern_s"])
    return out


def connected(cfg: dict[str, Any]) -> bool:
    return bool(cfg.get("url") and cfg.get("key"))


def public(cfg: dict[str, Any]) -> dict[str, Any]:
    """Was der Browser sehen darf. Der Schlüssel ist nie dabei."""
    return {"verbunden": connected(cfg), "url": cfg.get("url", ""), "an": bool(cfg.get("an")), "zaehler": bool(cfg.get("zaehler")), "bilder3d": cfg.get("bilder3d", True) is not False,
            "kind_s": cfg.get("kind_s", 45), "eltern_s": cfg.get("eltern_s", 60)}


def shown(cfg: dict[str, Any]) -> bool:
    """Das Tikko-Symbol erscheint erst nach der Einrichtung und nur, wenn der Schalter an ist."""
    return connected(cfg) and bool(cfg.get("an"))


def version_ok(v: Any) -> bool:
    try:
        a = tuple(int(x) for x in str(v).split(".")[:2])
    except ValueError:
        return False
    return a >= MIN_VERSION


def clean_do(tun: Any, d: Any, cfg: dict[str, Any]) -> dict[str, Any]:
    """Baut aus einer Anfrage des Tablets die Anfrage an Tikko. Nur bekannte Felder mit passender Art kommen durch."""
    if tun not in ACTIONS:
        raise TikkoFehler("Das geht am Wandtablet nicht.")
    d = d if isinstance(d, dict) else {}
    out: dict[str, Any] = {"tun": tun}
    if tun == "stand":
        return out
    if tun == "anmelden":
        if isinstance(d.get("id"), bool) or not isinstance(d.get("id"), int) or d["id"] < 1:
            raise TikkoFehler("Bitte zuerst dein Bild antippen.")
        out["id"] = d["id"]
        if isinstance(d.get("pin"), str) and 0 < len(d["pin"]) <= 8 and d["pin"].isdigit():
            out["pin"] = d["pin"]
        # Die Zeiten bis zum Abmelden kommen aus den Einstellungen, nicht vom Tablet.
        out["kind_s"], out["eltern_s"] = cfg.get("kind_s", 45), cfg.get("eltern_s", 60)
        return out
    tok = d.get("token")
    if not isinstance(tok, str) or not TOKEN_RE.fullmatch(tok):
        raise TikkoFehler("Du wurdest abgemeldet.")
    out["token"] = tok
    if tun in ("liste", "abmelden"):
        return out
    if d.get("aktion") not in ITEM_ACTIONS:
        raise TikkoFehler("Das geht am Wandtablet nicht.")
    if isinstance(d.get("id"), bool) or not isinstance(d.get("id"), int) or d["id"] < 1:
        raise TikkoFehler("Diese Aufgabe gibt es nicht.")
    out["aktion"], out["id"] = d["aktion"], d["id"]
    if d["aktion"] == "schritt":
        if isinstance(d.get("schritt"), bool) or not isinstance(d.get("schritt"), int) or d["schritt"] < 1:
            raise TikkoFehler("Diesen Schritt gibt es nicht.")
        out["schritt"], out["ok"] = d["schritt"], d.get("ok") is True
    if d["aktion"] == "nochmal" and isinstance(d.get("text"), str):
        out["text"] = d["text"].strip()[:500]
    return out


def clean_codes(raw: Any) -> list[str]:
    """Symbol-Codes, nach denen das Tablet fragt: nur gültige, ohne Doppelte, höchstens BILD_MAX_STUECK."""
    if not isinstance(raw, list):
        return []
    out: list[str] = []
    for c in raw:
        if isinstance(c, str) and CODE_RE.fullmatch(c) and c not in out:
            out.append(c)
        if len(out) >= BILD_MAX_STUECK:
            break
    return out


def error_text(status: int, body: Any) -> str:
    """Macht aus der Antwort von Tikko einen Satz für den Bildschirm."""
    if status == 401 and isinstance(body, dict) and "Schlüssel" in str(body.get("fehler", "")):
        return "Der Schlüssel stimmt nicht mehr. Bitte in den Einstellungen von Strom & Wärme neu einrichten."
    if isinstance(body, dict) and isinstance(body.get("fehler"), str):
        return body["fehler"][:200]
    return "Tikko hat nicht richtig geantwortet."
