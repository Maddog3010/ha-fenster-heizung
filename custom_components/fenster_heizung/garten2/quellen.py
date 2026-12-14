"""Katalog-Anbindung des neuen Gartens (Modul 10, Anbau): Fotos von Wikidata und Wikimedia Commons, Anbaudaten von Trefle.

Reine Logik ohne Home-Assistant-Importe. Alle Netzzugriffe laufen über einen übergebenen ``abruf``:

    async def abruf(url: str, params: dict | None, header: dict | None) -> tuple[int, str, bytes]

(Statuscode, Content-Type, Inhalt). So lässt sich alles mit festen Antworten testen.

Fotos: Wikidata kennt zu jeder Art ein Bild (P18). Das Foto kommt von Wikimedia Commons. Genommen werden nur frei lizenzierte
Bilder (gemeinfrei, CC0, CC BY, CC BY-SA). Autor, Lizenz und Seite werden mitgespeichert und in der Oberfläche angezeigt.
Trefle: Anbaudaten (englisch), jeder Nutzer trägt sein eigenes Token ein. Das Token bleibt auf dem Server.
"""
from __future__ import annotations

import base64
import html
import json
import re
from typing import Any, Awaitable, Callable

Abruf = Callable[[str, "dict[str, str] | None", "dict[str, str] | None"], Awaitable["tuple[int, str, bytes]"]]

WIKIDATA = "https://www.wikidata.org/w/api.php"
COMMONS = "https://commons.wikimedia.org/w/api.php"
TREFLE = "https://trefle.io/api/v1"
BILD_BREITE = 220
BILD_MAX_BYTES = 90_000
TOKEN_MAX = 200

# Wissenschaftliche Namen der 55 Pflanzen des Katalogs
WISS: dict[str, str] = {
    "tomate": "Solanum lycopersicum", "gurke": "Cucumis sativus", "paprika": "Capsicum annuum", "zucchini": "Cucurbita pepo",
    "kuerbis": "Cucurbita maxima", "aubergine": "Solanum melongena", "buschbohne": "Phaseolus vulgaris",
    "stangenbohne": "Phaseolus vulgaris", "erbse": "Pisum sativum", "moehre": "Daucus carota", "radieschen": "Raphanus sativus",
    "rote_bete": "Beta vulgaris", "kartoffel": "Solanum tuberosum", "zwiebel": "Allium cepa", "knoblauch": "Allium sativum",
    "lauch": "Allium porrum", "salat": "Lactuca sativa", "feldsalat": "Valerianella locusta", "spinat": "Spinacia oleracea",
    "mangold": "Beta vulgaris", "kohlrabi": "Brassica oleracea", "brokkoli": "Brassica oleracea", "blumenkohl": "Brassica oleracea",
    "weisskohl": "Brassica oleracea", "rosenkohl": "Brassica oleracea", "gruenkohl": "Brassica oleracea",
    "sellerie": "Apium graveolens", "fenchel": "Foeniculum vulgare", "rucola": "Eruca vesicaria", "mais": "Zea mays",
    "basilikum": "Ocimum basilicum", "petersilie": "Petroselinum crispum", "schnittlauch": "Allium schoenoprasum",
    "dill": "Anethum graveolens", "minze": "Mentha piperita", "thymian": "Thymus vulgaris", "rosmarin": "Salvia rosmarinus",
    "salbei": "Salvia officinalis", "erdbeere": "Fragaria ananassa", "himbeere": "Rubus idaeus", "johannisbeere": "Ribes rubrum",
    "stachelbeere": "Ribes uva-crispa", "brombeere": "Rubus fruticosus", "heidelbeere": "Vaccinium corymbosum",
    "weinrebe": "Vitis vinifera", "rhabarber": "Rheum rhabarbarum", "apfelbaum": "Malus domestica", "birnbaum": "Pyrus communis",
    "kirschbaum": "Prunus avium", "sauerkirsche": "Prunus cerasus", "pflaumenbaum": "Prunus domestica", "pfirsich": "Prunus persica",
    "walnuss": "Juglans regia", "quitte": "Cydonia oblonga", "feige": "Ficus carica",
}
# Für Arten, bei denen Wikidata unter einem anderen Namen führt (Kreuzungen, Kulturformen)
WIKIDATA_NAME: dict[str, str] = {
    "minze": "Mentha × piperita", "erdbeere": "Fragaria × ananassa", "kohlrabi": "Brassica oleracea var. gongylodes",
    "brokkoli": "Brassica oleracea var. italica", "blumenkohl": "Brassica oleracea var. botrytis",
    "weisskohl": "Brassica oleracea var. capitata", "rosenkohl": "Brassica oleracea var. gemmifera",
    "gruenkohl": "Brassica oleracea var. sabellica", "mangold": "Beta vulgaris subsp. vulgaris",
}


class QuellenFehler(Exception):
    """Fehler mit Text für den Nutzer."""


# ------------------------------------------------------------------ Hilfen
def _json(status: int, body: bytes, quelle: str) -> dict[str, Any]:
    if status == 429:
        raise QuellenFehler(f"{quelle}: zu viele Anfragen, bitte später erneut versuchen")
    if status != 200:
        raise QuellenFehler(f"{quelle}: Antwort {status}")
    try:
        data = json.loads(body.decode("utf-8"))
    except (ValueError, UnicodeDecodeError) as err:
        raise QuellenFehler(f"{quelle}: Antwort nicht lesbar") from err
    if not isinstance(data, dict):
        raise QuellenFehler(f"{quelle}: Antwort nicht lesbar")
    return data


def text_ohne_html(s: Any, maxlen: int = 120) -> str:
    t = re.sub(r"<[^>]*>", "", str(s or ""))
    t = re.sub(r"\s+", " ", html.unescape(t)).strip()
    return t[:maxlen]


_FREI = re.compile(r"^(public domain|pd\b|cc0|cc[- ]by(?![- ]n[cd])(?:[- ]sa)?\b|no restrictions|gfdl)", re.I)


def lizenz_frei(name: Any, nonfree: Any = None) -> bool:
    """Freie Lizenzen: gemeinfrei, CC0, CC BY, CC BY-SA. Nicht frei: NC, ND, nicht freie Dateien."""
    if str(nonfree or "").lower() in ("true", "1", "yes"):
        return False
    n = str(name or "").strip()
    if not n or re.search(r"\b(nc|nd)\b", n, re.I) or "non-commercial" in n.lower():
        return False
    return bool(_FREI.match(n)) and not n.lower().startswith("gfdl")


def _claim_wert(entity: dict[str, Any], prop: str) -> Any:
    claims = (entity.get("claims") or {}).get(prop) or []
    best = None
    for c in claims:
        if not isinstance(c, dict) or c.get("rank") == "deprecated":
            continue
        try:
            val = c["mainsnak"]["datavalue"]["value"]
        except (KeyError, TypeError):
            continue
        if c.get("rank") == "preferred":
            return val
        if best is None:
            best = val
    return best


def _norm(name: str) -> str:
    return re.sub(r"[^a-z]", "", name.lower())


# ------------------------------------------------------------------ Wikidata -> Commons
async def wikidata_bilddatei(abruf: Abruf, name: str, header: dict[str, str]) -> str:
    """Dateiname des Bildes (Commons) zur Art, aus Wikidata (P18). Prüft, dass der Eintrag wirklich diese Art ist (P225)."""
    st, _, body = await abruf(WIKIDATA, {"action": "wbsearchentities", "search": name, "language": "en", "type": "item",
                                         "limit": "5", "format": "json"}, header)
    ids = [r["id"] for r in _json(st, body, "Wikidata").get("search", []) if isinstance(r, dict) and str(r.get("id", "")).startswith("Q")]
    if not ids:
        raise QuellenFehler(f"Wikidata: nichts gefunden für {name}")
    st, _, body = await abruf(WIKIDATA, {"action": "wbgetentities", "ids": "|".join(ids), "props": "claims", "format": "json"}, header)
    ents = _json(st, body, "Wikidata").get("entities") or {}
    for qid in ids:
        e = ents.get(qid)
        if not isinstance(e, dict):
            continue
        taxon = _claim_wert(e, "P225")
        if not isinstance(taxon, str) or _norm(taxon) != _norm(name):
            continue
        bild = _claim_wert(e, "P18")
        if isinstance(bild, str) and bild.strip():
            return bild.strip()
    raise QuellenFehler(f"Wikidata: kein Bild für {name}")


async def commons_bild(abruf: Abruf, datei: str, header: dict[str, str]) -> dict[str, Any]:
    """Foto und Herkunft von Commons. Wirft QuellenFehler, wenn das Bild nicht frei lizenziert ist."""
    titel = "File:" + datei.replace("_", " ")
    st, _, body = await abruf(COMMONS, {
        "action": "query", "titles": titel, "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": str(BILD_BREITE),
        "iiextmetadatafilter": "Artist|LicenseShortName|NonFree|Restrictions", "format": "json"}, header)
    pages = (_json(st, body, "Commons").get("query") or {}).get("pages") or {}
    info = None
    for page in pages.values():
        ii = (page or {}).get("imageinfo")
        if isinstance(ii, list) and ii and isinstance(ii[0], dict):
            info = ii[0]
            break
    if not info or not info.get("thumburl"):
        raise QuellenFehler("Commons: Bild nicht gefunden")
    meta = info.get("extmetadata") or {}

    def mv(k: str) -> Any:
        v = meta.get(k)
        return v.get("value") if isinstance(v, dict) else None

    lizenz = text_ohne_html(mv("LicenseShortName"), 40)
    if not lizenz_frei(lizenz, mv("NonFree")) or text_ohne_html(mv("Restrictions"), 40) not in ("",):
        raise QuellenFehler(f"Commons: Lizenz nicht frei ({lizenz or 'unbekannt'})")
    thumb = str(info["thumburl"])
    if not thumb.startswith("https://upload.wikimedia.org/"):
        raise QuellenFehler("Commons: unerwartete Bildadresse")
    st, ctype, raw = await abruf(thumb, None, header)
    ctype = (ctype or "").split(";")[0].strip().lower()
    if st != 200 or ctype not in ("image/jpeg", "image/png", "image/webp"):
        raise QuellenFehler("Commons: Bild nicht ladbar")
    if not raw or len(raw) > BILD_MAX_BYTES:
        raise QuellenFehler("Commons: Bild zu groß")
    desc = str(info.get("descriptionurl") or "")
    if not desc.startswith("https://commons.wikimedia.org/"):
        desc = "https://commons.wikimedia.org/wiki/" + titel.replace(" ", "_")
    return {
        "bild": f"data:{ctype};base64," + base64.b64encode(raw).decode("ascii"),
        "autor": text_ohne_html(mv("Artist"), 80) or "unbekannt",
        "lizenz": lizenz, "seite": desc,
    }


async def foto_holen(abruf: Abruf, key: str, header: dict[str, str]) -> dict[str, Any]:
    if key not in WISS:
        raise QuellenFehler("Unbekannte Pflanze")
    name = WIKIDATA_NAME.get(key, WISS[key])
    try:
        datei = await wikidata_bilddatei(abruf, name, header)
    except QuellenFehler:
        if key not in WIKIDATA_NAME:
            raise
        datei = await wikidata_bilddatei(abruf, WISS[key], header)   # zweiter Versuch mit dem allgemeinen Namen
    res = await commons_bild(abruf, datei, header)
    res["wiss"] = name
    return res


# ------------------------------------------------------------------ Trefle
def token_pruefen(token: Any) -> str:
    t = str(token or "").strip()
    if not 8 <= len(t) <= TOKEN_MAX or not re.fullmatch(r"[A-Za-z0-9_\-\.=]+", t):
        raise QuellenFehler("Das Token sieht ungültig aus (nur Buchstaben, Ziffern und - _ . =)")
    return t


def _num(v: Any, lo: float, hi: float) -> float | None:
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not lo <= v <= hi:
        return None
    return round(float(v), 1)


def _cm(v: Any) -> float | None:
    return _num(v.get("cm") if isinstance(v, dict) else None, 0, 10000)


def trefle_daten(art: dict[str, Any]) -> dict[str, Any]:
    """Nützliche Anbaudaten aus einer Trefle-Art (nur geprüfte Zahlen und kurze Texte)."""
    d = art.get("main_species") if isinstance(art.get("main_species"), dict) and "growth" not in art else art
    g = d.get("growth") if isinstance(d.get("growth"), dict) else {}
    s = d.get("specifications") if isinstance(d.get("specifications"), dict) else {}
    out: dict[str, Any] = {
        "licht": _num(g.get("light"), 0, 10),
        "boden_feuchte": _num(g.get("atmospheric_humidity"), 0, 10),
        "boden_wasser": _num(g.get("soil_humidity"), 0, 10),
        "naehrstoffe": _num(g.get("soil_nutriments"), 0, 10),
        "ph_min": _num(g.get("ph_minimum"), 0, 14), "ph_max": _num(g.get("ph_maximum"), 0, 14),
        "frost_min_c": _num((g.get("minimum_temperature") or {}).get("deg_c") if isinstance(g.get("minimum_temperature"), dict) else None, -80, 60),
        "tage_bis_ernte": _num(g.get("days_to_harvest"), 0, 3650),
        "reihenabstand_cm": _cm(g.get("row_spacing")), "ausbreitung_cm": _cm(g.get("spread")),
        "hoehe_cm": _cm(s.get("average_height")) or _cm(s.get("maximum_height")),
        "aussaat": text_ohne_html(g.get("sowing"), 200),
        "name_en": text_ohne_html(d.get("common_name"), 60),
    }
    return {k: v for k, v in out.items() if v not in (None, "")}


async def trefle_holen(abruf: Abruf, key: str, token: str, header: dict[str, str]) -> dict[str, Any]:
    if key not in WISS:
        raise QuellenFehler("Unbekannte Pflanze")
    h = dict(header)
    h["Authorization"] = "Bearer " + token
    h["Accept"] = "application/json"
    name = WISS[key]
    st, _, body = await abruf(f"{TREFLE}/species/search", {"q": name}, h)
    if st in (401, 403):
        raise QuellenFehler("Trefle: Token abgelehnt")
    treffer = [r for r in _json(st, body, "Trefle").get("data", []) if isinstance(r, dict) and r.get("id")]
    gleich = [r for r in treffer if _norm(str(r.get("scientific_name", ""))) == _norm(name)]
    if not gleich:
        raise QuellenFehler(f"Trefle: nichts gefunden für {name}")
    st, _, body = await abruf(f"{TREFLE}/species/{int(gleich[0]['id'])}", None, h)
    if st in (401, 403):
        raise QuellenFehler("Trefle: Token abgelehnt")
    daten = trefle_daten(_json(st, body, "Trefle").get("data") or {})
    if not daten:
        raise QuellenFehler(f"Trefle: keine Anbaudaten zu {name}")
    daten["wiss"] = name
    return daten


async def token_testen(abruf: Abruf, token: str, header: dict[str, str]) -> None:
    h = dict(header)
    h["Authorization"] = "Bearer " + token
    st, _, body = await abruf(f"{TREFLE}/species/search", {"q": "tomato"}, h)
    if st in (401, 403):
        raise QuellenFehler("Trefle: Token abgelehnt")
    _json(st, body, "Trefle")
