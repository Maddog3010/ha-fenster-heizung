#!/usr/bin/env python3
"""Release-Plan für Strom & Wärme.

  plan    Wertet pakete.yml der Zweige beta und next aus und schickt den Katalog an das Dashboard
          (dash.stromwaerme.dev → Reiter Release). Ohne --post nur Ausgabe.
  build   Übernimmt die gewählten Pakete (--ids oder Umgebung IDS) samt Abhängigkeiten auf einen Zweig
          release-<Version> (Basis main), setzt Version und Changelog, baut panel.js, lässt die Tests laufen,
          lädt hoch, öffnet einen Pull Request und meldet das Ergebnis ans Dashboard (--post).

Die Auswahl passiert nur im Dashboard (hinter Cloudflare Access), nicht auf GitHub.
Umgebung: RELEASE_TOKEN (gleich wie im Worker), DASH_INGEST (Standard https://stats.stromwaerme.dev), GH_TOKEN.
Lokal: --dry (nichts hochladen) und PAKETE_FILE=… (Katalog aus einer Datei).
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
GEN = [  # werden beim Übernehmen immer aus main genommen und am Ende neu erzeugt
    "CHANGELOG.md",
    "custom_components/fenster_heizung/manifest.json",
    "custom_components/fenster_heizung/_rtcache.py",
    "custom_components/fenster_heizung/frontend/panel.js",
    "frontend-src/parts/02b-releases.js",
    "frontend-src/parts/01a-nachladen-liste.js",
]


# ---------------------------------------------------------------- Hilfen
def sh(*args: str, check: bool = True, inp: str | None = None) -> str:
    r = subprocess.run(args, cwd=ROOT, capture_output=True, text=True, input=inp)
    if check and r.returncode:
        raise RuntimeError(f"{' '.join(args)}\n{r.stdout}\n{r.stderr}")
    return r.stdout


def git(*args: str, check: bool = True) -> str:
    return sh("git", *args, check=check)


def show(ref: str, path: str) -> str:
    if path == "pakete.yml" and os.environ.get("PAKETE_FILE"):  # lokaler Test
        return Path(os.environ["PAKETE_FILE"]).read_text(encoding="utf-8")
    return git("show", f"{ref}:{path}", check=False)


def gh(*args: str, inp: str | None = None, check: bool = True) -> str:
    return sh("gh", *args, inp=inp, check=check)


def version_of(ref: str) -> str:
    return json.loads(show(ref, "custom_components/fenster_heizung/manifest.json") or "{}").get("version", "")


def stable_target() -> str:
    """Nächste stabile Nummer = Beta-Nummer ohne bN (2026.12.2b1 → 2026.12.2)."""
    v = re.sub(r"[bn]\d+$", "", version_of("origin/beta"))
    return v or version_of("origin/main")


def expand(versions: list[str]) -> list[str]:
    """['2026.12.1b9-b18'] → ['2026.12.1b9', …, '2026.12.1b18']."""
    out = []
    for v in versions or []:
        m = re.match(r"^(.+?)([bn])(\d+)-[bn]?(\d+)$", str(v))
        if m:
            out += [f"{m.group(1)}{m.group(2)}{i}" for i in range(int(m.group(3)), int(m.group(4)) + 1)]
        else:
            out.append(str(v))
    return out


# ---------------------------------------------------------------- Katalog
def catalog() -> dict[str, dict]:
    """Pakete aus beta und next zusammengeführt (beta gewinnt bei gleicher id)."""
    pk: dict[str, dict] = {}
    for ref in ("origin/next", "origin/beta"):
        txt = show(ref, "pakete.yml")
        if not txt:
            continue
        for p in (yaml.safe_load(txt) or {}).get("pakete", []):
            p["_ref"] = ref
            old = pk.get(p["id"], {})
            # Steht ein Paket in beiden Katalogen (z. B. Korrektur für beta und next), die Commits und Versionen
            # beider Zweige behalten – sonst gelten die next-Commits als „ohne Paket“
            commits = {**(old.get("commits") or {}), **(p.get("commits") or {})}
            versionen = list(dict.fromkeys([*(old.get("versionen") or []), *(p.get("versionen") or [])]))
            pk[p["id"]] = {**old, **p, "commits": commits, "versionen": versionen}
    for p in pk.values():
        p.setdefault("braucht", [])
        p.setdefault("ruhend", [])
        p["commits"] = {k: [str(c) for c in v] for k, v in (p.get("commits") or {}).items()}
    return pk


def selectable(p: dict) -> bool:
    return str(p.get("status", "")).split(" ")[0] in ("offen", "nur-next")


def unpacked_commits(pk: dict[str, dict]) -> list[tuple[str, str, str]]:
    """Commits auf beta/next seit `seit` (pakete.yml), die in keinem Paket stehen."""
    known = set()
    for p in pk.values():
        for cs in p["commits"].values():
            known |= {c[:7] for c in cs}
    seit: list[str] = []
    for r in ("origin/beta", "origin/next"):
        m = yaml.safe_load(show(r, "pakete.yml") or "{}") or {}
        v = m.get("seit") or []
        seit += [str(x) for x in (v if isinstance(v, list) else [v])]
    out: list[tuple[str, str, str]] = []
    for ref in ("origin/beta", "origin/next"):
        excl = [f"^{x}" for x in dict.fromkeys(seit)] + ["^origin/main"]
        for line in git("log", "--no-merges", "--format=%h|%s", "--abbrev=7", *excl, ref, check=False).splitlines():
            h, _, s = line.partition("|")
            if h[:7] in known or any(o[0] == h[:7] for o in out) or "pakete.yml" in s or s.startswith(("Release-Plan", "Paket-Katalog")):
                continue
            if subprocess.run(["git", "merge-base", "--is-ancestor", h, "origin/main"], cwd=ROOT).returncode == 0:
                continue  # schon in main (gleicher Commit)
            out.append((h[:7], ref.split("/")[1], s))
    return out


# ---------------------------------------------------------------- Dashboard
def post(path: str, payload: dict) -> bool:
    import urllib.request
    tok = os.environ.get("RELEASE_TOKEN", "")
    if not tok:
        print("::warning::RELEASE_TOKEN fehlt – nichts ans Dashboard gesendet")
        return False
    url = os.environ.get("DASH_INGEST", "https://stats.stromwaerme.dev").rstrip("/") + path
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), method="POST",
                                 headers={"content-type": "application/json", "authorization": f"Bearer {tok}", "user-agent": "strom-waerme-release-plan"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            print(f"Dashboard: {r.status} {r.read()[:200]!r}")
            return True
    except Exception as x:  # noqa: BLE001
        print(f"::warning::Dashboard nicht erreichbar: {x}")
        return False


def plan_json(pk: dict[str, dict], target: str) -> dict:
    keys = ("name", "art", "modul", "kanal", "versionen", "braucht", "ruhend", "risiko", "ab_werk", "getestet", "status", "weglassen", "hinweis", "lounge", "lounge_text")
    pakete = [{"id": p["id"], **{k: p.get(k) for k in keys if p.get(k) is not None}} for p in pk.values()]
    for p in pakete:
        p["modul"] = str(p.get("modul", ""))
        p["getestet"] = str(p.get("getestet", ""))
        p["versionen"] = [str(v) for v in p.get("versionen", [])]
    return {"v": 1, "at": __import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat(timespec="seconds"),
            "target": target, "stand": {"main": version_of("origin/main"), "beta": version_of("origin/beta"), "next": version_of("origin/next")},
            "pakete": pakete, "ohne": [{"h": h, "zweig": z, "s": s[:200]} for h, z, s in unpacked_commits(pk)]}


def cmd_plan(a) -> None:
    data = plan_json(catalog(), stable_target())
    if a.post and not a.dry:
        post("/v1/release/plan", data)
    else:
        print(json.dumps(data, ensure_ascii=False, indent=1))


# ---------------------------------------------------------------- Zusammenstellen
def resolve(pk: dict[str, dict], chosen: set[str]) -> tuple[list[str], list[str]]:
    """Abhängigkeiten ergänzen. Gibt (alle Pakete, automatisch ergänzte) zurück."""
    sel, added = set(chosen), []
    todo = list(chosen)
    while todo:
        p = pk.get(todo.pop())
        for b in (p or {}).get("braucht", []):
            if b not in sel and b in pk and selectable(pk[b]):
                sel.add(b); added.append(b); todo.append(b)
    return sorted(sel), added


def ordered_commits(pk: dict[str, dict], ids: list[str]) -> list[tuple[str, str]]:
    """Commits der Pakete in der Reihenfolge, in der sie auf beta/next entstanden sind."""
    want: dict[str, str] = {}
    for i in ids:
        cm = pk[i]["commits"]
        for z in (("beta",) if cm.get("beta") else ("next",)):   # main baut auf beta auf: dieselbe Änderung nicht noch einmal aus next holen
            for c in cm.get(z, []):
                want[git("rev-parse", c).strip()] = i
    order = []
    for ref in ("origin/beta", "origin/next"):
        for h in git("rev-list", "--reverse", "--topo-order", f"origin/main..{ref}").split():
            if h in want and h not in [o[0] for o in order]:
                order.append((h, want[h]))
    missing = set(want) - {o[0] for o in order}
    if missing:
        raise RuntimeError("Commits nicht auf beta/next gefunden: " + ", ".join(m[:7] for m in missing))
    return order


def subseq(small: list, big: list) -> bool:
    it = iter(big)
    return all(any(x == y for y in it) for x in small)


def merge_inserts(base: list, ours: list, theirs: list) -> list | None:
    """Dreiwege-Zusammenführung, wenn beide Seiten gegenüber der Basis nur einfügen."""
    import difflib

    def ins(other: list) -> dict[int, list] | None:
        res: dict[int, list] = {}
        for op, a1, a2, b1, b2 in difflib.SequenceMatcher(None, base, other, autojunk=False).get_opcodes():
            if op == "insert":
                res.setdefault(a1, []).extend(other[b1:b2])
            elif op != "equal":
                return None
        return res
    io, it = ins(ours), ins(theirs)
    if io is None or it is None:
        return None
    out: list = []
    for k in range(len(base) + 1):
        o, t = io.get(k, []), it.get(k, [])
        if subseq(t, o):      # Ergänzung des Commits steckt schon in main
            out += o
        elif subseq(o, t):
            out += t
        elif not base and o and t:  # beide legen dieselbe Stelle verschieden an
            return None
        else:
            out += o + t
        if k < len(base):
            out.append(base[k])
    return out


def auto_resolve(path: str) -> bool:
    """Konflikte lösen, bei denen eine Seite nur Zeilen ergänzt (Basis unverändert am Anfang oder Ende).
    Braucht merge.conflictStyle=diff3. Gibt True zurück, wenn die Datei danach konfliktfrei ist."""
    f = ROOT / path
    try:
        lines = f.read_text(encoding="utf-8").splitlines(keepends=True)
    except (OSError, UnicodeDecodeError):
        return False
    out, i = [], 0
    while i < len(lines):
        if not lines[i].startswith("<<<<<<< "):
            out.append(lines[i]); i += 1; continue
        j = i + 1; ours = []
        while j < len(lines) and not lines[j].startswith("||||||| "):
            if lines[j].startswith(("=======", ">>>>>>> ")):
                return False
            ours.append(lines[j]); j += 1
        j += 1; base = []
        while j < len(lines) and not lines[j].startswith("======="):
            base.append(lines[j]); j += 1
        j += 1; theirs = []
        while j < len(lines) and not lines[j].startswith(">>>>>>> "):
            theirs.append(lines[j]); j += 1
        if j >= len(lines):
            return False
        merged = merge_inserts(base, ours, theirs)
        if merged is None and len(base) == len(ours) == len(theirs):
            merged = []
            for b_, o_, t_ in zip(base, ours, theirs):
                if o_ == b_ or o_ == t_:   # nur der Commit ändert diese Zeile (oder beide gleich)
                    merged.append(t_)
                    continue
                if t_ == b_:               # nur main ändert diese Zeile
                    merged.append(o_)
                    continue
                if re.match(r"  [a-z0-9]+: \{ v: \"", o_):  # Modulversions-Tabelle: Zeile des Moduls, das nicht (nur) von diesem Paket kommt – Stand von main behalten
                    merged.append(o_)
                    continue
                tok = merge_inserts(*(re.findall(r"\"[^\"]*\"|'[^']*'|\w+|\s+|.", x) for x in (b_, o_, t_)))
                if tok is None:
                    merged = None
                    break
                merged.append("".join(tok))
        if merged is None and len(base) == len(theirs) and subseq(ours, base):
            # main hat nur Zeilen der Basis weggelassen (z. B. Tabellenzeile eines nicht übernommenen Pakets), der Commit ändert andere
            keep, k = [], 0
            for b_, t_ in zip(base, theirs):
                if k < len(ours) and ours[k] == b_:
                    keep.append(t_); k += 1
            merged = keep
        n = len(base)
        if merged is None:  # eine Seite ändert, die andere ergänzt nur vorne oder hinten
            if theirs[:n] == base:
                merged = ours + theirs[n:]
            elif n and theirs[-n:] == base:
                merged = theirs[:-n] + ours
            elif ours[:n] == base:
                merged = theirs + ours[n:]
            elif n and ours[-n:] == base:
                merged = ours[:-n] + theirs
        if merged is None:
            return False
        out += merged
        i = j + 1
    f.write_text("".join(out), encoding="utf-8")
    git("add", path)
    return True


def pick(h: str, skip: list[str] | None = None) -> str | None:
    """Ein Commit übernehmen. Erzeugte Dateien und `schon_in_main` bleiben wie in main.
    Gibt die Konfliktdateien zurück oder None."""
    subprocess.run(["git", "-c", "merge.conflictStyle=diff3", "cherry-pick", "-n", h], cwd=ROOT, capture_output=True, text=True)
    keep = list(GEN) + list(skip or [])
    for line in git("status", "--porcelain").splitlines():
        if line[:2] == "AA":  # Datei von beiden angelegt: main hat die neuere Fassung
            keep.append(line[3:].strip())
        elif line[:2] in ("DU", "UD") and line[3:].strip() == "pakete.yml":  # Katalog gibt es nur auf beta/next, nie auf main
            git("rm", "-q", "-f", "--cached", "--", "pakete.yml", check=False)
            (ROOT / "pakete.yml").unlink(missing_ok=True)
    for f in keep:
        if git("ls-files", "--", f).strip() or git("diff", "--cached", "--name-only", "--", f).strip():
            git("checkout", "HEAD", "--", f, check=False)  # Stand von main bzw. vom letzten übernommenen Commit
            git("add", "--", f, check=False)
    for f in git("diff", "--name-only", "--diff-filter=U").split():
        auto_resolve(f)
    rest = git("diff", "--name-only", "--diff-filter=U").strip()
    if rest:
        git("cherry-pick", "--abort", check=False)
        git("reset", "-q", "--hard", "HEAD", check=False)
        return rest
    msg = git("log", "-1", "--format=%B", h).rstrip() + f"\n\n(cherry picked from commit {h})\n"
    git("commit", "-q", "--allow-empty", "-C", h, check=False)
    git("commit", "-q", "--amend", "--allow-empty", "-m", msg, check=False)
    git("cherry-pick", "--quit", check=False)
    return None


def changelog_sections(text: str) -> dict[str, str]:
    out = {}
    for sec in re.split(r"(?m)^(?=## \[)", text):
        m = re.match(r"## \[([^\]]+)\]", sec)
        if m:
            out[m.group(1)] = sec
    return out


def bullets(sec: str) -> dict[str, list[str]]:
    res: dict[str, list[str]] = {}
    head = "Neu"
    cur = None
    for line in sec.splitlines()[1:]:
        if line.startswith("### "):
            head = line[4:].strip(); cur = None; continue
        if line.startswith("- "):
            cur = line
            res.setdefault(head, []).append(cur)
        elif cur and line.startswith("  ") and line.strip():
            res[head][-1] += " " + line.strip()
    return res


def release_text(pk: dict[str, dict], ids: list[str], target: str, date: str) -> str:
    secs = {**changelog_sections(show("origin/next", "CHANGELOG.md")), **changelog_sections(show("origin/beta", "CHANGELOG.md"))}
    groups: dict[str, list[str]] = {"Neu": [], "Geändert": [], "Behoben": [], "Für Entwickler": []}
    for i in ids:
        per: dict[str, list[str]] = {k: [] for k in groups}
        for v in expand(pk[i].get("versionen", [])):
            for h, bl in bullets(secs.get(v, "")).items():
                key = h if h in groups else ("Behoben" if h.lower().startswith(("korr", "fehler", "beho")) else None)
                if key is None:
                    continue
                if key in ("Geändert", "Behoben") and pk[i].get("art") in ("funktion", "optik"):
                    continue  # Korrekturen innerhalb der Beta betreffen niemanden, der nur Stabil nutzt
                for b in bl:
                    if key != "Für Entwickler" and not b.startswith("- **"):
                        continue  # nur die Hauptpunkte (fett)
                    if b not in per[key] and b not in groups[key]:
                        per[key].append(b)
        for key, bl in per.items():
            if key in ("Neu", "Geändert") and len(bl) > 3:  # großes Paket: eine Zeile mit den Stichworten
                titles = []
                for b in bl:
                    t = re.sub(r"\s*\(\d[\d.]*(, Build \d+)?\)", "", re.match(r"- \*\*(.+?)\*\*", b).group(1)).strip(" .:")
                    t = re.sub(r"^Modul \d+\s*·\s*", "", t)
                    if t not in titles:
                        titles.append(t)
                more = f" und {len(titles) - 12} weitere Punkte" if len(titles) > 12 else ""
                groups[key].append(f"- **{pk[i]['name']}:** " + ", ".join(titles[:12]) + more + ".")
            else:
                groups[key] += bl
    names = ", ".join(pk[i]["name"] for i in ids)
    rest = [p for p in pk.values() if selectable(p) and p["id"] not in ids and p.get("kanal") != "next"]
    sleeping = sorted({r for i in ids for r in pk[i].get("ruhend", []) if r not in ids})
    L = [f"## [{target}] - {date}", "",
         f"Stabile Version mit diesen Paketen aus den Testversionen: {names}.", ""]
    for h, bl in groups.items():
        if bl:
            L += [f"### {h}", *bl, ""]
    hints = []
    if rest:
        hints.append("- **Noch in der Beta:** " + ", ".join(p["name"] for p in rest) + ".")
    if sleeping:
        hints.append("- **Ruhend enthalten:** Code für " + ", ".join(pk[s]["name"] for s in sleeping if s in pk) + " ist dabei, bleibt aber ohne dieses Paket unsichtbar.")
    hints.append("- Nach dem Update Home Assistant neu starten und die Seite neu laden.")
    L += ["### Hinweise", *hints, ""]
    return "\n".join(L)


def cmd_build(a) -> None:
    pk, target = catalog(), stable_target()
    raw = a.ids or os.environ.get("IDS", "")
    key = a.key or os.environ.get("KEY", "")
    run = f"{os.environ.get('GITHUB_SERVER_URL', 'https://github.com')}/{os.environ.get('GITHUB_REPOSITORY', '')}/actions/runs/{os.environ.get('GITHUB_RUN_ID', '')}"

    def report(**kw) -> None:
        if a.post and not a.dry and re.fullmatch(r"[0-9a-f]{12}", key or ""):
            post("/v1/release/result", {"v": 1, "key": key, "target": target, "run": run, **kw})

    chosen = {c for c in re.split(r"[,\s]+", raw) if re.fullmatch(r"[a-z0-9][a-z0-9.-]{1,40}", c)}
    chosen = {c for c in chosen if c in pk and selectable(pk[c])}
    if not chosen:
        print("Nichts gewählt – es gibt nichts zusammenzustellen.")
        report(ok=False, error="Nichts gewählt (oder die Pakete sind nicht mehr offen).")
        return
    ids, added = resolve(pk, chosen)
    branch = f"release-{target}"
    git("checkout", "-q", "-B", branch, "origin/main")
    order = ordered_commits(pk, ids)
    for h, pid in order:
        bad = pick(h, pk[pid].get("schon_in_main"))
        if bad:
            msg = (f"❌ Zusammenstellen abgebrochen: Commit `{h[:7]}` aus Paket `{pid}` lässt sich nicht automatisch übernehmen.\n\n"
                   f"Konflikt in:\n```\n{bad}\n```\nMeist fehlt ein Paket, auf dem es aufbaut.")
            print(msg)
            report(ok=False, ids=ids, added=added, error=f"Commit {h[:7]} aus Paket {pid} lässt sich nicht automatisch übernehmen. Konflikt in: {bad}. Meist fehlt ein Paket, auf dem es aufbaut (braucht in pakete.yml), sonst Claude von Hand zusammenführen lassen.")
            sys.exit(1)
    # Version, Changelog, Build
    date = git("log", "-1", "--format=%cs").strip() if a.dry else __import__("datetime").date.today().isoformat()
    text = release_text(pk, ids, target, date)
    mf = ROOT / "custom_components/fenster_heizung/manifest.json"
    mf.write_text(re.sub(r'"version": "[^"]+"', f'"version": "{target}"', mf.read_text(encoding="utf-8")), encoding="utf-8")
    cl = ROOT / "CHANGELOG.md"
    s = cl.read_text(encoding="utf-8")
    i = s.index("\n## [") + 1
    cl.write_text(s[:i] + text + "\n" + s[i:], encoding="utf-8")
    sh(sys.executable, "frontend-src/build.py")
    tests = subprocess.run([sys.executable, "-m", "pytest", "-q", "tests"], cwd=ROOT, capture_output=True, text=True)
    t_line = (tests.stdout.strip().splitlines() or ["?"])[-1]
    git("add", "-u")
    git("commit", "-q", "-m", f"Release {target} (stabil): {', '.join(ids)}")
    (ROOT / "release-text.md").write_text(text, encoding="utf-8")
    summary = (f"Pakete: {', '.join('`'+i+'`' for i in ids)}"
               + (f"\nAutomatisch ergänzt (braucht): {', '.join('`'+x+'`' for x in added)}" if added else "")
               + f"\nCommits: {len(order)} · Tests: {t_line}")
    print(summary)
    if a.dry:
        print("\n" + text)
        return
    git("push", "-f", "origin", branch)
    ok = tests.returncode == 0
    body = (f"Zusammengestellt im Release-Plan (Dashboard).\n\n{summary}\n\n"
            + ("" if ok else "⚠️ **Tests fehlgeschlagen** – nicht zusammenführen.\n\n")
            + f"Release-Text (auch in CHANGELOG.md):\n\n```\n{text}\n```\n\nNach dem Zusammenführen: Release mit Tag `{target}`, Ziel `main`, kein Pre-Release.")
    pr = gh("pr", "create", "--base", "main", "--head", branch, "--title", f"Release {target} (stabil)", "--body-file", "-", inp=body, check=False).strip()
    if not pr.startswith("http"):  # gibt es schon einen offenen Pull Request für den Zweig?
        pr = gh("pr", "view", branch, "--json", "url", "--jq", ".url", check=False).strip()
    if not pr.startswith("http"):
        repo = os.environ.get("GITHUB_REPOSITORY", "Maddog3010/ha-fenster-heizung")
        pr = f"https://github.com/{repo}/compare/main...{branch}?expand=1"
    report(ok=ok, ids=ids, added=added, tests=t_line, commits=len(order), pr=pr, branch=branch, text=text)
    if not ok:
        sys.exit(1)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["plan", "build"])
    ap.add_argument("--post", action="store_true", help="Katalog bzw. Ergebnis ans Dashboard senden")
    ap.add_argument("--key", help="Kennung des Laufs aus dem Dashboard")
    ap.add_argument("--dry", action="store_true", help="nur anzeigen, nichts hochladen")
    ap.add_argument("--ids", help="Pakete ohne Issue, z. B. m10-garten,hausakte-garantien")
    a = ap.parse_args()
    try:
        {"plan": cmd_plan, "build": cmd_build}[a.cmd](a)
    except Exception as x:  # unerwarteter Fehler: im Dashboard sichtbar machen
        key = a.key or os.environ.get("KEY", "")
        if a.cmd == "build" and a.post and not a.dry and re.fullmatch(r"[0-9a-f]{12}", key or ""):
            run = f"{os.environ.get('GITHUB_SERVER_URL', 'https://github.com')}/{os.environ.get('GITHUB_REPOSITORY', '')}/actions/runs/{os.environ.get('GITHUB_RUN_ID', '')}"
            post("/v1/release/result", {"v": 1, "key": key, "run": run, "ok": False, "error": f"Unerwarteter Fehler: {str(x)[:1500]}"})
        raise


if __name__ == "__main__":
    main()
