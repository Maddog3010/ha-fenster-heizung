"""Rätselketten R2 „Logbuch“, R3 „Schatzkarte“, R4 „Die Lange Reise“ (Lounge 2.0, L5-Nachtrag) – reine Logik.

Gemeinsames Muster: Eine Kette baut auf der vorigen auf (R2 nach „Nachtwache“, R3 nach R2, R4 nach R3). Jede Aufgabe ist ein Wort, das nur
aus der Zahl des Hauses (seed) entsteht. Zu sehen ist nur der Hinweis der aktuellen Aufgabe. Zeitregeln: Wartezeit nach der letzten Lösung und
bei manchen Aufgaben „nur nachts“. Fehlversuche sperren 1 Minute, 1 Stunde, dann 24 Stunden. Ein Hinweis zeigt den ersten Buchstaben.
Alles, was die Lösung verrät, bleibt im Backend; die Oberfläche bekommt nur den Hinweistext.
"""
from __future__ import annotations

import hashlib
from typing import Any

WOERTER = ["SONNE", "STROM", "FLUSS", "LICHT", "BLITZ", "FLAMME", "PEGEL", "KOMET", "DAMPF", "FUNKE", "ZEIGER", "WELLE", "STERN", "MONDEN", "KRISTALL",
           "NEBEL", "TURM", "GLOCKE", "LATERNE", "KOMPASS", "SEGEL", "QUELLE", "ANKER", "LEUCHTE", "WINDRAD", "FACKEL"]
STERNE = ["SIRIUS", "VEGA", "ALTAIR", "DENEB", "RIGEL", "POLARIS", "CAPELLA"]
ZEILEN = {"A": "Am Abend atmet das Haus", "B": "Bald wird es still", "C": "Ceterum: alles bleibt warm", "D": "Der Zähler schläft", "E": "Ein Licht bleibt an",
          "F": "Fern rauscht der Fluss", "G": "Gleich kommt die Sonne", "H": "Heizung und Himmel halten Wache", "I": "In der Nacht zählt jede Zahl",
          "J": "Jeder Raum hat seine Zeit", "K": "Kein Fenster bleibt offen", "L": "Leise läuft die Pumpe", "M": "Morgen früh ist es soweit",
          "N": "Nichts geht verloren", "O": "Oben auf dem Dach wartet das Licht", "P": "Prüfe, was du schon weißt", "Q": "Quer durchs Haus zieht ein Faden",
          "R": "Rund um die Uhr rechnet das Haus", "S": "Still sammelt sich die Sonne", "T": "Tag um Tag wächst das Buch", "U": "Unten im Keller summt es",
          "V": "Viele kleine Schritte", "W": "Wärme wandert weiter", "X": "Xenon-hell leuchtet der Mond", "Y": "Yacht und Hafen – ein Bild", "Z": "Zuletzt zählt das Ganze"}
SPERREN = (60, 3600, 86400)
# Orte der Fundstücke (Seiten der Lounge und Module des Panels). Der Kern sagt nur, WO etwas liegt; die Seite zeigt den Text.
ORTE = {"start": "Lounge › Start", "neu": "Neu für dich", "extras": "Extras", "mitreden": "Mitreden", "support": "Support", "erfolge": "Erfolge",
        "aussehen": "Abzeichen & Aussehen", "bilder": "Meine Bilder", "konto": "Konto", "m_wp": "Fenster & Heizung", "m_pv": "Energie-Übersicht",
        "m_auto": "Elektroauto & Wallbox", "grundriss": "Haus & Grundriss"}
VITRINE = ["karte_gezeichnet", "dein_zweig"]   # Reihenfolge in der Vitrine: erst das Siegel der Karte, dann das des Weges
SCHLUSS = {"k": "Das Logbuch schließt kühl und klar: Das Haus hat die Nacht überstanden.", "w": "Das Logbuch schließt warm: Im Haus bleibt ein Licht an."}
KNAME = {"r2": "Logbuch", "r3": "Schatzkarte", "r4": "Die Lange Reise"}
H = 3600.0
D = 86400.0
REISE_ORTE = ["start", "konto", "extras", "erfolge", "bilder", "mitreden", "start"]


def _h(seed: int, name: str) -> int:
    return int(hashlib.sha256(f"{seed}|{name}".encode()).hexdigest()[:8], 16)


def wort(seed: int, name: str, liste: list[str] | None = None) -> str:
    li = liste or WOERTER
    return li[_h(seed, name) % len(li)]


def caesar(w: str, k: int) -> str:
    return "".join(chr((ord(c) - 65 + k) % 26 + 65) for c in w)


def anagramm(w: str, seed: int) -> str:
    z = list(w)
    for i in range(len(z) - 1, 0, -1):
        j = _h(seed, f"an{i}") % (i + 1)
        z[i], z[j] = z[j], z[i]
    r = "".join(z)
    return r if r != w else r[::-1]


def norm(x: str) -> str:
    return "".join(c for c in str(x or "").upper().replace("Ä", "AE").replace("Ö", "OE").replace("Ü", "UE").replace("ß", "SS") if "A" <= c <= "Z")


def neu() -> dict[str, Any]:
    return {"teil": 0, "ts": 0.0, "fehl": 0, "sperre": 0.0, "hinweise": 0, "fertig": False, "zw": {"a": 0, "b": 0, "c": 0}, "fehler_gesamt": 0, "wk": 0, "start": 0.0, "sup": False, "weg": "", "vit": False, "fz": [], "bt": 0, "v": 2}


def sauber(raw: Any) -> dict[str, Any]:
    z = neu()
    if isinstance(raw, dict):
        for k in ("teil", "hinweise", "fehl", "fehler_gesamt", "wk"):
            if isinstance(raw.get(k), int) and not isinstance(raw.get(k), bool):
                z[k] = max(0, min(raw[k], 999999 if k == "wk" else 99))
        for k in ("ts", "sperre", "start"):
            if isinstance(raw.get(k), (int, float)) and not isinstance(raw.get(k), bool):
                z[k] = float(raw[k])
        z["fertig"] = raw.get("fertig") is True
        z["sup"] = raw.get("sup") is True
        z["vit"] = raw.get("vit") is True
        z["v"] = raw.get("v") if raw.get("v") == 2 else 0
        z["bt"] = max(0, min(int(raw["bt"]), 10_000_000)) if isinstance(raw.get("bt"), int) and not isinstance(raw.get("bt"), bool) else 0
        fz = raw.get("fz")
        z["fz"] = [norm(x)[:12] for x in fz[:3] if norm(x)] if isinstance(fz, list) else []
        z["weg"] = raw.get("weg") if raw.get("weg") in ("k", "w") else ""
        zw = raw.get("zw")
        if isinstance(zw, dict):
            z["zw"] = {k: max(0, min(int(zw.get(k, 0)), 2)) if isinstance(zw.get(k, 0), int) else 0 for k in "abc"}
    return z


# ------------------------------------------------------------------ Logbuch (R2) nach Konzept: sechs Teile an sechs Orten
R2_FARBEN = {"meer": ("Türkis", "Himmelblau"), "polar": ("Indigo", "Violett"), "abend": ("Dunkelrot", "Rosa")}
R2_KUEHL = ("meer", "polar")


def r2_wort(seed: int) -> str:
    """Das fehlende Wort des Logbuchs (aus der Hauszahl)."""
    return wort(seed, "r2w")


def r2_teile(w: str) -> tuple[str, str, str]:
    """Das Wort in drei Stücke: eines aus dem Verlauf, eines aus dem Bild (verschlüsselt), eines aus der Fußnote."""
    n = len(w)
    i1 = max(1, n // 3)
    i2 = max(i1 + 1, (2 * n) // 3)
    return w[:i1], w[i1:i2], w[i2:]


def r2_tagesfarben(seed: int, tag_n: int) -> tuple[str, str]:
    """Die Tagesfarbe wechselt täglich: eine kühle und eine warme Lösung (beide gelten)."""
    return R2_KUEHL[_h(seed, f"r2k{tag_n}") % 2], "abend"


def r2_vers(seed: int, tag_n: int) -> str:
    k, w = r2_tagesfarben(seed, tag_n)
    (a, b), (c, d) = R2_FARBEN[k], R2_FARBEN[w]
    return (f"Der Support antwortet mit einem Vers: „Zwei Wege hat die Nacht heut’ Abend. Kühl in {a} und {b}, oder warm in {c} und {d}. "
            "Gib dem Kopf den Verlauf, den du wählst, und tippe die Vorschau an.“")


def r2_abend(stunde: int) -> bool:
    return 17 <= stunde < 23


def r2_frei(st: dict[str, Any], a: dict[str, Any], ctx: dict[str, Any], jetzt: float, stunde: int) -> tuple[bool, float]:
    """(frei, Wartezeit in Sekunden). Bild erst am Folgetag, Fußnote nur abends."""
    if a.get("tag") and int(ctx.get("tag_n", 0)) <= int(st.get("bt", 0)):
        return False, float(ctx.get("bis_mitternacht", 3600)) or 3600.0
    if a.get("nur") == "abend" and not r2_abend(stunde):
        return False, 0.0
    return True, 0.0


def r2_aktion(st: dict[str, Any], seed: int, ctx: dict[str, Any], jetzt: float, stunde: int, akt: str, wert: str = "") -> dict[str, Any]:
    """Die Handlungen des Logbuchs: Support (Wort), Farbe (Vorschau), Bild (erzeugen), Notiz (ins Logbuch schreiben)."""
    af = aufgaben("r2", seed, ctx)
    if st["fertig"] or st["teil"] >= len(af) or af[st["teil"]]["akt"] != akt:
        return {"ok": False, "code": "nicht_jetzt"}
    a = af[st["teil"]]
    if st["sperre"] > jetzt:
        return {"ok": False, "code": "sperre", "sperre": int(st["sperre"] - jetzt)}
    if not r2_frei(st, a, ctx, jetzt, stunde)[0]:
        return {"ok": False, "code": "nicht_jetzt"}
    neu_e = [a["erfolg"]] if a.get("erfolg") else []
    ww = r2_wort(seed)
    p1, p2, p3 = r2_teile(ww)
    code = "weiter"
    if akt == "support":
        if norm(wert) != norm(wort(seed, "r2a")):
            return _sperre(st, jetzt)
        code = "antwort"
    elif akt == "farbe":
        k, w = r2_tagesfarben(seed, int(ctx.get("tag_n", 0)))
        g = str(wert or "").strip().lower()
        if g not in (k, w):
            return {"ok": False, "code": "nichts"}
        st["weg"] = "k" if g == k else "w"
        st["fz"].append(p1)
        code = "farbe"
    elif akt == "bild":
        st["bt"] = int(ctx.get("tag_n", 0))
        code = "bild"
    elif akt == "notiz":
        st["fz"].append(a["zeile"])
        code = "notiz"
    st["teil"] += 1
    st["sup"], st["ts"], st["fehl"] = False, jetzt, 0
    return {"ok": True, "code": code, "neu": neu_e, "fz": list(st["fz"])}


# ------------------------------------------------------------------ Aufgaben je Kette
# Eine Aufgabe: dict(id, text, antworten (Menge erlaubter Wörter), wartet (Stunden nach der letzten Lösung), nur (None|"nacht"), erfolg (id|None))
def aufgaben(kette: str, seed: int, ctx: dict[str, Any]) -> list[dict[str, Any]]:
    if kette == "r2":
        w1, ww = wort(seed, "r2a"), r2_wort(seed)
        p1, p2, p3 = r2_teile(ww)
        k = int(ctx.get("spitzen", 3)) or 3
        zeilen = " · ".join(ZEILEN[c] for c in w1)
        return [
            {"id": "r2-1", "ort": "neu", "text": f"Im Logbuch stehen Zeilen, die nicht in die Neuigkeiten gehören: {zeilen}. Das Haus verbirgt etwas am Anfang jeder Zeile. Wer das Wort kennt, sagt es dem Support.", "antw": {w1}, "wartet": 0, "nur": None, "erfolg": "zeile_fuer_zeile", "akt": "support"},
            {"id": "r2-2", "ort": "support", "text": r2_vers(seed, int(ctx.get("tag_n", 0))), "antw": set(), "wartet": 0, "nur": None, "erfolg": None, "akt": "farbe"},
            {"id": "r2-3", "ort": "bilder", "text": "Die Vorschau erzeugt ein Bild. Am Rand steht eine Zeile – aber sie ist erst morgen zu lesen.", "antw": set(), "wartet": 0, "nur": None, "erfolg": None, "akt": "bild"},
            {"id": "r2-4", "ort": "bilder", "text": "Das Bild von gestern. Am Rand steht eine verschlüsselte Zeile: jeder Buchstabe ist um die Zahl der Spitzen verschoben.", "antw": set(), "wartet": 0, "nur": None, "erfolg": None, "akt": "notiz", "tag": True, "zeile": caesar(p2, k)},
            {"id": "r2-5", "ort": "extras", "text": "Ein Extra trägt eine Fußnote, solange es „wartet“. Sie steht nur am Abend da.", "antw": set(), "wartet": 0, "nur": "abend", "erfolg": None, "akt": "notiz", "zeile": p3},
            {"id": "r2-6", "ort": None, "text": "Letzte Seite: Im Logbuch fehlt ein Wort. Setze es aus den Teilen ein, die du notiert hast.", "antw": {ww}, "wartet": 0, "nur": None, "erfolg": "logbuch_geschlossen", "akt": "antwort", "eingabe": True}]
    if kette == "r3":
        wk = int(ctx.get("wk", 0))
        kw = wort(seed, "r3k" + (f"w{wk}" if wk else ""))
        out = [{"id": "r3-0", "ort": "erfolge", "text": "Die Schatzkarte dieser Woche entsteht aus deinen Zahlen. Sie zeigt Wege, die zu deinem Haus passen: Sonne und Dach, Heizung und Wärme, Auto und Wallbox. Schreibe das Wort an der Karte: „" + caesar(kw, 5) + "“ – es ist um fünf verschoben.", "antw": {kw}, "wartet": 0, "nur": None, "erfolg": "karte_gezeichnet"}]
        return out
    if kette == "r4":
        reihe = sorted(STERNE, key=lambda s: _h(seed, "r4" + s))
        return [{"id": f"r4-{i + 1}", "stern": anagramm(s, seed + i), "text": f"Station {i + 1} von 7. Ein Stern, dessen Buchstaben nicht stimmen: „{anagramm(s, seed + i)}“. Einmal am Tag leuchtet einer.", "ort": REISE_ORTE[i], "art": {2: "flacker", 4: "versteckt", 6: "sterne"}.get(i, "text"), "antw": {s} | ({"".join(x[0] for x in reihe)} if i == 6 else set()), "wartet": 0, "nur": None, "erfolg": None}
                for i, s in enumerate(reihe)]
    return []


ZWEIG_NAMEN = {"a": "Sonne und Dach", "b": "Heizung und Wärme", "c": "Auto und Wallbox"}
ZWEIG_ORT = {"a": "m_pv", "b": "m_wp", "c": "m_auto"}
ZWEIG_CTX = {"a": "pv", "b": "heiz", "c": "auto"}


def zweige_frei(ctx: dict[str, Any]) -> list[str]:
    """Nur Wege, die zum Haus passen (PV, Heizung, Wallbox). Ohne Treffer bleibt der Weg der Wärme."""
    return [z for z in "abc" if ctx.get(ZWEIG_CTX[z], True)] or ["b"]


def zweig_wort(seed: int, z: str, n: int, wk: int = 0) -> str:
    return wort(seed, f"r3{z}{n}" + (f"w{wk}" if wk else ""), WOERTER[::-1])


def woche_key(jetzt) -> int:
    """Wochen der Schatzkarte beginnen samstags um 8 Uhr (Ortszeit). Schlüssel = Jahr*100 + ISO-Woche der um 2 Tage verschobenen Zeit."""
    from datetime import timedelta
    s = (jetzt - timedelta(hours=8)).date() + timedelta(days=2)
    y, w, _ = s.isocalendar()
    return y * 100 + w


def tick_r3(st: dict[str, Any], wk: int) -> None:
    """Wochenwechsel: unfertig = neue Karte mit neuen Wörtern; fertig bleibt fertig. Alter Stand ohne Woche läuft mit den alten Wörtern weiter."""
    if st["fertig"] or st["wk"] == wk:
        return
    if st["wk"] == 0:
        if st["teil"] == 0 and not any(st["zw"].values()):
            st["wk"] = wk
        return
    n = neu()
    n.update({"wk": wk, "hinweise": st["hinweise"], "fehler_gesamt": st["fehler_gesamt"]})
    st.clear()
    st.update(n)


def support_frage(st: dict[str, Any], seed: int, ctx: dict[str, Any], jetzt: float, stunde: int, eingabe: str) -> dict[str, Any]:
    """Logbuch Teil 1→2: Das Wort aus den Zeilen an den Support schreiben. Der Support antwortet dann mit dem Vers (Fundstück am Support)."""
    return r2_aktion(st, seed, ctx, jetzt, stunde, "support", eingabe)


def reise_fenster(j) -> float | None:
    """Beginn der Reise dieses Jahres (1. Dezember, 8 Uhr, Ortszeit), nur solange die Woche läuft – sonst None."""
    from datetime import datetime, timedelta
    s = datetime(j.year, 12, 1, 8, 0, tzinfo=j.tzinfo)
    return s.timestamp() if s <= j < s + timedelta(days=6, hours=16) else None


def tick_r4(st: dict[str, Any], j) -> None:
    """In der Reise-Woche beginnt der Lauf am 1. Dezember. Teil-Stand aus früheren Läufen bleibt; ein fertiger Lauf wird nicht neu gestartet."""
    s = reise_fenster(j)
    if s and not st["fertig"] and abs(st["start"] - s) > 1:
        st["start"] = s


def test_start(st: dict[str, Any], j) -> None:
    """Nur für den Entwickler: Reise jetzt starten (Tag 1 = heute 8 Uhr)."""
    from datetime import timedelta
    h = j.replace(hour=8, minute=0, second=0, microsecond=0)
    st["start"] = (h if j >= h else h - timedelta(days=1)).timestamp()


def woche_start(j) -> float:
    """Samstag 8 Uhr (Ortszeit) der laufenden Schatzkarten-Woche."""
    from datetime import timedelta
    d = j - timedelta(hours=8)
    s = (d - timedelta(days=(d.weekday() - 5) % 7)).replace(hour=8, minute=0, second=0, microsecond=0)
    return s.timestamp()


def _final_ab(st: dict[str, Any], ctx: dict[str, Any]) -> float:
    """Der Schatz zeigt sich frühestens Sonntag 20 Uhr (36 Stunden nach Wochenbeginn). Alter Stand ohne Woche: sofort."""
    return float(ctx.get("wstart", 0)) + 36 * H if st.get("wk") and ctx.get("wstart") else 0.0


def _vit_ok(st: dict[str, Any]) -> bool:
    """Die Vitrine muss geordnet sein – bei altem Stand ohne Woche nicht."""
    return bool(st.get("vit")) or not st.get("wk")


def vitrine_pruefen(st: dict[str, Any], vitrine: list[str]) -> dict[str, Any]:
    """Schatzkarte Teil 4: Die ersten beiden Plätze der Vitrine müssen die Siegel in der richtigen Reihenfolge tragen."""
    if st["fertig"] or st["teil"] < 1 or not any(v >= 2 for v in st["zw"].values()):
        return {"ok": False, "code": "nicht_jetzt"}
    if list(vitrine)[:2] != VITRINE:
        return {"ok": False, "code": "falsch_vitrine"}
    st["vit"] = True
    return {"ok": True, "code": "vitrine"}


def _kctx(kette: str, st: dict[str, Any], ctx: dict[str, Any]) -> dict[str, Any]:
    return {**ctx, "wk": st.get("wk", 0)} if kette == "r3" else ctx


def kette_info(kette: str, st: dict[str, Any], seed: int, ctx: dict[str, Any], jetzt: float, stunde: int) -> dict[str, Any]:
    """Was die Oberfläche sehen darf: der Hinweis der aktuellen Aufgabe, ob sie schon freigegeben ist und die Sperre."""
    ctx = _kctx(kette, st, ctx)
    af = aufgaben(kette, seed, ctx)
    info: dict[str, Any] = {"kette": kette, "fertig": st["fertig"], "teil": st["teil"], "von": len(af) if kette != "r3" else 4, "sperre": int(max(0, st["sperre"] - jetzt)), "hinweise": st["hinweise"]}
    if st["fertig"] and kette != "r3":
        if kette == "r2":
            info["schluss"] = SCHLUSS.get(st.get("weg") or "k", "")
        return info
    if kette == "r3" and st["teil"] >= 1:
        fz = zweige_frei(ctx)
        info["zweige"] = [{"z": z, "name": ZWEIG_NAMEN[z], "n": st["zw"][z], "ort": ZWEIG_ORT[z], "hinweis": f"Wort {st['zw'][z] + 1} von 2 – such in „{ORTE[ZWEIG_ORT[z]]}“"} for z in fz if st["zw"][z] < 2]
        fertig_weg = any(st["zw"][z] >= 2 for z in fz)
        if not info["zweige"] and not (fertig_weg and not st["fertig"]):
            return info
        info["text"] = ("Am Ende der Wege liegt der Schatz. Schreibe das Wort deines fertigen Weges rückwärts. Im Grundriss stehen die Anfangsbuchstaben deiner Funde." if fertig_weg else "Wähle einen Weg. Jede Antwort bringt einen Weg ein Stück weiter.")
        ab, vit = _final_ab(st, ctx), _vit_ok(st)
        info["final"] = not st["fertig"] and fertig_weg and jetzt >= ab and vit
        if fertig_weg and not st["fertig"] and not vit:
            info["text"] = "Dein Weg ist zu Ende. Lege in der Vitrine die Siegel der Woche in die richtige Reihenfolge (Seite „Aussehen“)."
        elif fertig_weg and not st["fertig"] and jetzt < ab:
            info["text"] = "Dein Weg ist zu Ende. Der Schatz zeigt sich am Sonntag um 20 Uhr."
            info["final_in"] = int(ab - jetzt)
        return info
    i = st["teil"]
    if i >= len(af):
        return info
    a = af[i]
    if kette == "r2":
        frei, warte = r2_frei(st, a, ctx, jetzt, stunde)
        info.update(frei=frei, warte=int(warte), nur=a["nur"], ort=a.get("ort"), fz=list(st["fz"]), eingabe=bool(a.get("eingabe")))
        if a.get("eingabe"):   # Teil 6: das fehlende Wort, Hinweise nach 24 h und 72 h
            n = st["hinweise"]
            info["hinweis_n"] = n
            info["hinweis_in"] = int(max(0, st["ts"] + (24 if n == 0 else 72) * H - jetzt)) if n < 2 else None
            info["text"] = a["text"]
        elif frei:
            info["text"] = f"Such in „{ORTE[a['ort']]}“. Dort liegt der nächste Teil."
        elif a.get("tag"):
            info["text"] = "Das Bild ist noch nicht fertig. Es zeigt sich morgen."
        else:
            info["text"] = "Diese Fußnote zeigt sich nur am Abend (ab 17 Uhr)."
        return info
    if kette == "r4":   # Jeden Tag ab 8 Uhr ein Teil; Tag 7 bis 24 Uhr. Außerhalb der Woche ruht die Reise.
        s = st["start"]
        info["ort"], info["nur"], info["tag"] = a.get("ort"), None, 0
        if not s or jetzt >= s + 6 * D + 16 * H:
            info.update(frei=False, warte=0, text="Die Lange Reise öffnet einmal im Jahr: ab dem 1. Dezember, sieben Tage lang. Dein Stand bleibt erhalten.")
            return info
        oeffnet = s + i * D
        info["tag"] = min(7, int((jetzt - s) // D) + 1)
        info["frei"], info["warte"] = jetzt >= oeffnet, int(max(0, oeffnet - jetzt))
        info["text"] = (f"Such in „{ORTE[a['ort']]}“. Dort leuchtet der Stern von Tag {i + 1}." if info["frei"] else "Der nächste Stern öffnet sich ab 8 Uhr.")
        return info
    warte = st["ts"] + a["wartet"] * H - jetzt if st["ts"] else 0
    info["frei"] = warte <= 0 and not (a["nur"] == "nacht" and not (stunde >= 22 or stunde < 5))
    info["warte"] = int(max(0, warte))
    info["nur"] = a["nur"]
    info["ort"] = a.get("ort")
    if info["frei"]:
        info["text"] = a["text"] if a.get("ort") in (None, "erfolge") else f"Such in „{ORTE[a['ort']]}“. Dort liegt die nächste Seite."
    else:
        info["text"] = "Das Buch ist gerade geschlossen." if warte > 0 else "Diese Seite ist nur nachts lesbar."
    return info


def _fund_r3(st: dict[str, Any], seed: int, ctx: dict[str, Any], ort: str) -> list[dict[str, str]]:
    if st["teil"] < 1:
        return []
    c, wk, out = _kctx("r3", st, ctx), st.get("wk", 0), []
    fz = zweige_frei(c)
    for z in fz:
        n = st["zw"][z]
        if n < 2 and ZWEIG_ORT[z] == ort:
            out.append({"kette": "r3", "name": KNAME["r3"], "text": f"Weg „{ZWEIG_NAMEN[z]}“, Wort {n + 1} von 2: „{anagramm(zweig_wort(seed, z, n, wk), seed)}“. Die Buchstaben sind durcheinander."})
    if ort == "aussehen" and not st["fertig"] and not _vit_ok(st) and any(st["zw"][z] >= 2 for z in fz):
        out.append({"kette": "r3", "name": KNAME["r3"], "art": "vitrine", "aktion": "vitrine",
                    "text": "Die Siegel dieser Woche gehören in die Vitrine, ganz nach vorn: zuerst das Siegel, das die Karte zeichnet, dann das, das den Weg geht."})
    if ort == "grundriss":
        bu = [zweig_wort(seed, z, i, wk)[0] for z in fz for i in range(st["zw"][z])]
        if bu and not st["fertig"]:
            out.append({"kette": "r3", "name": KNAME["r3"], "text": "Im Grundriss sind die Funde dieser Woche markiert: " + " · ".join(bu) + " (Anfangsbuchstaben der Wörter, die du gefunden hast)."})
    return out


def _fund_r2(st: dict[str, Any], seed: int, ctx: dict[str, Any], jetzt: float, stunde: int, ort: str) -> list[dict[str, Any]]:
    """Logbuch: was an diesem Ort liegt. Nur der Teil, bei dem die Kette gerade steht."""
    af = aufgaben("r2", seed, ctx)
    i = st["teil"]
    if st["fertig"] or i >= len(af):
        return []
    a = af[i]
    f = {"kette": "r2", "name": KNAME["r2"]}
    frei = r2_frei(st, a, ctx, jetzt, stunde)[0]
    if i == 0 and ort == "support":
        return [{**f, "text": "Das Logbuch wartet auf ein Wort. Schreibe es an den Support.", "art": "eingabe", "aktion": "support"}]
    if a.get("ort") != ort or not frei:
        return []
    if i == 0 or i == 1:
        return [{**f, "text": a["text"]}]
    if i == 2:
        return [{**f, "text": a["text"], "art": "bild", "aktion": "bild"}]
    if i == 3:
        return [{**f, "text": a["text"], "art": "bildzeile", "aktion": "notiz", "zeile": a["zeile"]}]
    if i == 4:
        return [{**f, "text": a["text"], "art": "notiz", "aktion": "notiz", "zeile": a["zeile"]}]
    return []


def fundstueck(ketten: dict[str, dict[str, Any]], seed: int, ctx: dict[str, Any], jetzt: float, stunde: int, ort: str) -> list[dict[str, str]]:
    """Was an einem Ort gerade liegt: nur der Text der aktuellen Aufgabe, nur wenn sie frei ist. Nichts, was eine Lösung verrät."""
    out: list[dict[str, str]] = []
    if ort not in ORTE:
        return out
    for k, st in ketten.items():
        if k == "r3":
            out += _fund_r3(st, seed, ctx, ort)
            continue
        if k == "r2":
            out += _fund_r2(st, seed, ctx, jetzt, stunde, ort)
            continue
        if st["fertig"]:
            continue
        af = aufgaben(k, seed, ctx)
        i = st["teil"]
        if i >= len(af) or af[i].get("ort") != ort:
            continue
        if not kette_info(k, st, seed, ctx, jetzt, stunde).get("frei"):
            continue
        a, f = af[i], {"kette": k, "name": KNAME[k], "text": af[i]["text"]}
        if k == "r2" and a["id"] == "r2-2":   # Der Support antwortet erst, wenn man ihm das Wort aus Teil 1 schreibt
            if not st.get("sup"):
                f.update(text="Schreibe das Wort aus dem ersten Teil des Logbuchs an den Support.", art="eingabe", aktion="support")
        elif k == "r4" and a.get("art") == "flacker":
            s = a["stern"]
            c = -(-len(s) // 3)
            f.update(text="Ein Extra flackert dreimal. Achte auf die Buchstaben.", art="flacker", teile=[s[x:x + c] for x in range(0, len(s), c)][:3])
        elif k == "r4" and a.get("art") == "versteckt":
            f.update(text="Das Jahres-Poster trägt ein verstecktes Zeichen. Schau genau hin.", art="versteckt", versteckt=a["stern"])
        elif k == "r4" and a.get("art") == "sterne":
            sw = sorted(STERNE, key=lambda x: _h(seed, "r4" + x))
            f.update(text="Sieben Sterne leuchten. Verbinde sie in der Reihenfolge deiner sieben Tage.", art="sterne",
                     buchstaben=[x[0] for x in sorted(sw, key=lambda x: _h(seed, "r4pos" + x))])
        out.append(f)
    return out


def _sperre(st: dict[str, Any], jetzt: float) -> dict[str, Any]:
    st["fehl"] += 1
    st["fehler_gesamt"] += 1
    s = SPERREN[min(st["fehl"], 3) - 1]
    st["sperre"] = jetzt + s
    return {"ok": False, "code": "falsch", "sperre": s}


def antwort(kette: str, st: dict[str, Any], seed: int, ctx: dict[str, Any], jetzt: float, stunde: int, eingabe: str) -> dict[str, Any]:
    """Eine Antwort prüfen. Neue Erfolge stehen in „neu“."""
    e = norm(eingabe)
    if st["fertig"] and kette != "r3":   # R3 nimmt auch danach noch Wege an (Zusatz-Weg „Alle Zweige“)
        return {"ok": True, "code": "schon"}
    if st["sperre"] > jetzt:
        return {"ok": False, "code": "sperre", "sperre": int(st["sperre"] - jetzt)}
    info = kette_info(kette, st, seed, ctx, jetzt, stunde)
    ctx = _kctx(kette, st, ctx)
    wk = st.get("wk", 0)
    if kette == "r3" and st["teil"] >= 1:
        fz = zweige_frei(ctx)
        for z in fz:
            n = st["zw"][z]
            if n < 2 and e == zweig_wort(seed, z, n, wk):
                st["zw"][z] += 1
                st["fehl"] = 0
                neu_e = []
                fertige = [k for k in fz if st["zw"][k] >= 2]
                if st["zw"][z] == 2:
                    if len(fertige) == 1:
                        neu_e.append("dein_zweig")
                    if len(fertige) == len(fz) and len(fz) > 1:
                        neu_e.append("alle_zweige")
                st["ts"] = jetzt
                return {"ok": True, "code": "weg", "neu": neu_e, "zw": dict(st["zw"])}
        if not st["fertig"] and any(v >= 2 for v in st["zw"].values()):
            if jetzt < _final_ab(st, ctx) or not _vit_ok(st):
                return {"ok": False, "code": "nicht_jetzt"}
            for z in fz:
                if st["zw"][z] >= 2 and e == zweig_wort(seed, z, 1, wk)[::-1]:
                    st["fertig"], st["teil"], st["fehl"] = True, 5, 0
                    return {"ok": True, "code": "geloest", "neu": ["schatz_im_haus"]}
        return _sperre(st, jetzt)
    af = aufgaben(kette, seed, ctx)
    if st["teil"] >= len(af) or not info.get("frei"):
        return {"ok": False, "code": "nicht_jetzt"}
    a = af[st["teil"]]
    if kette == "r2" and not a.get("eingabe"):
        return {"ok": False, "code": "nicht_jetzt"}
    if e not in {norm(x) for x in a["antw"]} and not (a.get("zahl") and "".join(c for c in str(eingabe) if c.isdigit()) in a["antw"]):
        return _sperre(st, jetzt)
    st["teil"] += 1
    st["sup"] = False
    st["ts"], st["fehl"] = jetzt, 0
    neu_e = [a["erfolg"]] if a.get("erfolg") else []
    if kette == "r2":
        neu_e.insert(0, "das_fehlende_wort")
    if st["teil"] >= len(af) and kette != "r3":
        st["fertig"] = True
        if kette == "r4":
            neu_e.append("sternenkarte")
            if st["hinweise"] == 0 and st["fehler_gesamt"] == 0 and ctx.get("max"):
                neu_e.append("waechter_der_sterne")
    return {"ok": True, "code": "geloest" if st["fertig"] else "weiter", "neu": neu_e}


def hinweis(kette: str, st: dict[str, Any], seed: int, ctx: dict[str, Any], jetzt: float, stunde: int) -> dict[str, Any]:
    """Der erste Buchstabe der aktuellen Antwort (zählt als Hinweis – das nimmt dem Wächter der Sterne die Bedingung)."""
    info = kette_info(kette, st, seed, ctx, jetzt, stunde)
    ctx = _kctx(kette, st, ctx)
    if st["fertig"] or not info.get("frei", kette == "r3"):
        return {"ok": False, "code": "nicht_jetzt"}
    if kette == "r3":
        return {"ok": False, "code": "kein_hinweis"}
    a = aufgaben(kette, seed, ctx)[st["teil"]]
    if kette == "r2":
        n = st["hinweise"]
        if not a.get("eingabe") or n >= 2 or jetzt < st["ts"] + (24 if n == 0 else 72) * H:
            return {"ok": False, "code": "nicht_jetzt"}
        w = r2_wort(seed)
        st["hinweise"] += 1
        return {"ok": True, "code": "hinweis", "text": f"Das fehlende Wort hat {len(w)} Buchstaben." if n == 0 else f"Das fehlende Wort endet auf „{w[-1]}“."}
    st["hinweise"] += 1
    return {"ok": True, "code": "hinweis", "buchstabe": sorted(a["antw"])[0][0]}
