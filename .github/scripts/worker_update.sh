#!/usr/bin/env bash
# Statistik-Worker aktualisieren – läuft in der GitHub Action worker-update.yml (nicht auf deinem Rechner).
# Modi (Umgebungsvariable MODE): heads | update | rollback | crash. Der Fortschritt geht an POST /v1/update/status des Dashboards.
set -uo pipefail

MODE="${MODE:-}"; KEY="${KEY:-}"; RUN_URL="${RUN_URL:-}"
DASH_INGEST="${DASH_INGEST:-https://stats.stromwaerme.dev}"; STATS_URL="${STATS_URL:-https://stats.stromwaerme.dev}"
WORK="${WORK:-statistik-worker}"; REPO="${REPO:-.}"
DONE_FLAG="${RUNNER_TEMP:-/tmp}/upd_done"; LOG="$(mktemp)"
CUR_STEP=""; MARK=""; NEW_VERSION=""; PREV_VERSION=""; TESTS_SUMMARY=""; T_BUILD=0; T_PATCH=0; MIGS=()

mask() {
  local t="$1" v
  for v in "${CLOUDFLARE_API_TOKEN:-}" "${RELEASE_TOKEN:-}" "${CLOUDFLARE_ACCOUNT_ID:-}"; do [ -n "$v" ] && t="${t//"$v"/***}"; done
  printf '%s' "$t"
}
post() {   # $1 = Pfad, $2 = JSON
  curl -fsS --max-time 20 -X POST "$DASH_INGEST$1" -H "authorization: Bearer ${RELEASE_TOKEN:-}" -H "content-type: application/json" --data "$2" >/dev/null 2>&1 \
    || echo "::warning::Rückmeldung an das Dashboard fehlgeschlagen ($1)"
}
step() {   # Schritt, Zustand (wartet|läuft|ok|fehler|übersprungen), Hinweis
  echo "== $1: $2 ${3:-}"
  post /v1/update/status "$(jq -nc --arg k "$KEY" --arg r "$RUN_URL" --arg id "$1" --arg s "$2" --arg n "${3:-}" '{v:1,key:$k,run:$r,status:"läuft",steps:{($id):$s},notes:{($id):$n}}')"
}
finish() {   # Status (fertig|fehler|zurückgerollt), Text
  local err lg migs
  err="$(mask "${2:-}")"; lg="$(mask "$(tail -c 3500 "$LOG" 2>/dev/null)")"
  migs="$(printf '%s\n' "${MIGS[@]:-}" | jq -R . | jq -sc 'map(select(length>0))')"
  post /v1/update/status "$(jq -nc --arg k "$KEY" --arg r "$RUN_URL" --arg st "$1" --arg err "$err" --arg lg "$lg" --arg vid "$NEW_VERSION" --arg pv "$PREV_VERSION" \
    --arg mark "$MARK" --arg tests "$TESTS_SUMMARY" --argjson b "${T_BUILD:-0}" --argjson p "${T_PATCH:-0}" --argjson migs "$migs" \
    '{v:1,key:$k,run:$r,status:$st,error:$err,log:$lg,version_id:$vid,prev_version:$pv,mark:$mark,tests:$tests,migs:$migs} + (if $b > 0 then {build:$b,patch:$p} else {} end)')"
  : > "$DONE_FLAG"
  echo "== Ergebnis: $1 ${2:-}"
  [ "$1" = fertig ] && exit 0
  exit 1
}
fail() { [ -n "$CUR_STEP" ] && step "$CUR_STEP" fehler "$1"; finish fehler "$1"; }

# ------------------------------------------------------------------ Absturz-Meldung (letzter Schritt der Action)
if [ "$MODE" = crash ]; then
  [ -f "$DONE_FLAG" ] && exit 0
  [[ "$KEY" =~ ^[0-9a-f]{12}$ ]] || exit 0
  finish fehler "Die Action ist unerwartet abgebrochen. Details im Lauf auf GitHub."
fi

# ------------------------------------------------------------------ Stand der Zweige melden
if [ "$MODE" = heads ]; then
  j='{}'
  for b in main beta next; do
    f="$(git -C "$REPO" show "origin/$b:statistik-worker/src/worker.js" 2>/dev/null)" || continue
    line="$(printf '%s\n' "$f" | grep -m1 'export const DASH = {')"
    bu="$(printf '%s' "$line" | grep -oE 'build: *[0-9]+' | grep -oE '[0-9]+' | head -1)"; pa="$(printf '%s' "$line" | grep -oE 'patch: *[0-9]+' | grep -oE '[0-9]+' | head -1)"
    [ -n "$bu" ] || continue
    sha="$(git -C "$REPO" rev-parse --short=12 "origin/$b")"; sub="$(git -C "$REPO" log -1 --format=%s "origin/$b")"; dd="$(git -C "$REPO" log -1 --format=%cs "origin/$b")"
    j="$(jq -c --arg b "$b" --arg sha "$sha" --arg sub "$sub" --arg dd "$dd" --argjson bu "$bu" --argjson pa "${pa:-0}" '. + {($b):{sha:$sha,build:$bu,patch:$pa,subject:$sub,date:$dd}}' <<<"$j")"
  done
  echo "$j"
  post /v1/update/heads "$(jq -nc --argjson h "$j" '{v:1,heads:$h}')"
  exit 0
fi

# ------------------------------------------------------------------ Vorbereitung für update und rollback
[ "$MODE" = update ] || [ "$MODE" = rollback ] || { echo "Unbekannter Modus: $MODE"; exit 2; }
[[ "$KEY" =~ ^[0-9a-f]{12}$ ]] || { echo "Kennung fehlt oder ist ungültig"; exit 2; }
[[ "${SOURCE:-main}" =~ ^(main|beta|next)$ ]] || fail "Unbekannte Quelle: ${SOURCE:-}"
for v in CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID D1_DATABASE_ID TEAM_DOMAIN POLICY_AUD RELEASE_TOKEN; do
  [ -n "${!v:-}" ] || finish fehler "Das GitHub-Secret $v fehlt (Settings → Secrets and variables → Actions)."
done
[[ "$D1_DATABASE_ID" =~ ^[0-9a-f-]{36}$ ]] || finish fehler "D1_DATABASE_ID sieht nicht wie eine Datenbank-ID aus."
[[ "$TEAM_DOMAIN" =~ ^[a-z0-9.-]+\.cloudflareaccess\.com$ ]] || finish fehler "TEAM_DOMAIN muss auf .cloudflareaccess.com enden."
[[ "$POLICY_AUD" =~ ^[0-9a-f]{32,128}$ ]] || finish fehler "POLICY_AUD sieht nicht wie ein Audience-Tag aus."
cd "$WORK" || finish fehler "Ordner $WORK nicht gefunden."
# Platzhalter nur auf diesem Runner ersetzen. Ohne die echten Werte würde der Zugriffsschutz des Dashboards nie freigeben.
sed -i "s|HIER-DIE-ID-AUS-WRANGLER-D1-CREATE-EINTRAGEN|$D1_DATABASE_ID|; s|DEIN-TEAM.cloudflareaccess.com|$TEAM_DOMAIN|; s|HIER-DEN-AUD-TAG-EINTRAGEN|$POLICY_AUD|" wrangler.toml
! grep -qE 'HIER-D|DEIN-TEAM' wrangler.toml || finish fehler "wrangler.toml enthält noch Platzhalter."

WR="npx --yes wrangler@4"
deployed_version() { $WR deployments list --json 2>/dev/null | jq -r '[.[]?] | last | .versions[0].version_id // empty' 2>/dev/null; }
health() { curl -fsS --max-time 15 "$STATS_URL/health" 2>/dev/null || echo '{}'; }

CUR_JSON="$(health)"; CUR_BUILD="$(jq -r '.build // 0' <<<"$CUR_JSON" 2>/dev/null || echo 0)"
PREV_VERSION="$(deployed_version || true)"
echo "Läuft jetzt: $CUR_JSON · Version $PREV_VERSION"

# ------------------------------------------------------------------ Zurückrollen
if [ "$MODE" = rollback ]; then
  [[ "${VERSION_ID:-}" =~ ^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$ ]] || finish fehler "Ungültige Versions-ID."
  CUR_STEP=deploy; step deploy läuft "Version ${VERSION_ID:0:8}"
  out="$($WR rollback "$VERSION_ID" --message "Zurückgerollt über das Dashboard" --yes 2>&1)" || { printf '%s\n' "$out" | tail -15 >> "$LOG"; fail "Zurückrollen fehlgeschlagen."; }
  printf '%s\n' "$out" | tail -5 >> "$LOG"; NEW_VERSION="$VERSION_ID"; step deploy ok "Version ${VERSION_ID:0:8}"
  CUR_STEP=health; step health läuft; sleep 8
  j="$(health)"; [ "$(jq -r '.ok // false' <<<"$j")" = true ] || fail "Health meldet nach dem Zurückrollen keinen Erfolg: $j"
  T_BUILD="$(jq -r '.build // 0' <<<"$j")"; T_PATCH="$(jq -r '.patch // 0' <<<"$j")"
  step health ok "Build $T_BUILD"; PREV_VERSION=""
  finish fertig ""
fi

# ------------------------------------------------------------------ Aktualisieren
line="$(grep -m1 'export const DASH = {' src/worker.js)"
T_BUILD="$(printf '%s' "$line" | grep -oE 'build: *[0-9]+' | grep -oE '[0-9]+' | head -1)"; T_PATCH="$(printf '%s' "$line" | grep -oE 'patch: *[0-9]+' | grep -oE '[0-9]+' | head -1)"
[ -n "$T_BUILD" ] || finish fehler "Im Zweig ${SOURCE} steht keine Build-Nummer in src/worker.js."
T_PATCH="${T_PATCH:-0}"
echo "Ziel: Build $T_BUILD.$T_PATCH aus $SOURCE (läuft jetzt: Build $CUR_BUILD)"

# 1) Tests
CUR_STEP=tests
if [ "${OPT_TESTS:-true}" = true ]; then
  step tests läuft; n=0
  for f in test/test*.js; do
    out="$(node "$f" 2>&1)" || { printf '%s\n' "$out" | tail -25 >> "$LOG"; fail "Test $f ist rot – es wurde nichts verändert."; }
    n=$((n+1))
  done
  TESTS_SUMMARY="$n Testdateien grün"; step tests ok "$n Dateien grün"
else step tests übersprungen "ausgeschaltet"; fi

# 2) Rückspul-Marke der Datenbank (Cloudflare Time Travel, 30 Tage). Es verlässt keine Kopie der Daten Cloudflare.
CUR_STEP=backup
if [ "${OPT_BACKUP:-true}" = true ]; then
  step backup läuft
  out="$($WR d1 time-travel info stats --json 2>&1)"
  MARK="$(jq -r '.bookmark // empty' <<<"$out" 2>/dev/null)"
  [ -n "$MARK" ] || out="$($WR d1 time-travel info stats 2>&1)"
  printf '%s\n' "$out" | tail -5 >> "$LOG"
  [ -n "$MARK" ] || MARK="$(grep -oE '[0-9a-f]{8}-[0-9a-f]{8}-[0-9a-f]{8}-[0-9a-f]{32}' <<<"$out" | head -1)"
  [ -n "$MARK" ] || fail "Die Rückspul-Marke der Datenbank konnte nicht gelesen werden."
  step backup ok "Marke ${MARK:0:13}…"
else step backup übersprungen "ausgeschaltet"; fi

# 3) Migrationen (nur Ergänzungen; neuer als der laufende Build, nicht neuer als das Ziel)
CUR_STEP=migrate; step migrate läuft
for f in $(ls migrate-build*.sql 2>/dev/null | sort -V); do
  num="${f//[^0-9]/}"
  [ "$num" -gt "$CUR_BUILD" ] && [ "$num" -le "$T_BUILD" ] || continue
  if out="$($WR d1 execute stats --remote --yes --file="$f" 2>&1)"; then printf '%s\n' "$out" | tail -3 >> "$LOG"; MIGS+=("$f")
  elif grep -qi "duplicate column name" <<<"$out"; then MIGS+=("$f")
  else printf '%s\n' "$out" | tail -15 >> "$LOG"; fail "Migration $f ist fehlgeschlagen. Der Worker wurde nicht verändert."; fi
done
step migrate ok "${#MIGS[@]} eingespielt"

# 4) Veröffentlichen
CUR_STEP=deploy; step deploy läuft
out="$($WR deploy 2>&1)" || { printf '%s\n' "$out" | tail -20 >> "$LOG"; fail "Veröffentlichen ist fehlgeschlagen. Der laufende Worker ist unverändert."; }
printf '%s\n' "$out" | tail -8 >> "$LOG"
NEW_VERSION="$(grep -oE 'Current Version ID: [0-9a-f-]{36}' <<<"$out" | head -1 | grep -oE '[0-9a-f-]{36}')"
[ -n "$NEW_VERSION" ] || NEW_VERSION="$(deployed_version || true)"
step deploy ok "${NEW_VERSION:0:8}"

# 5) Health prüfen, bei Fehler zurückrollen
CUR_STEP=health; step health läuft
ok=0
for i in 1 2 3 4 5 6 7 8 9 10; do
  j="$(health)"
  if [ "$(jq -r '.build // 0' <<<"$j")" = "$T_BUILD" ] && [ "$(jq -r '.patch // 0' <<<"$j")" = "$T_PATCH" ]; then ok=1; break; fi
  sleep 6
done
if [ "$ok" = 1 ]; then step health ok "Build $T_BUILD.$T_PATCH"; finish fertig ""; fi
msg="Health meldet nicht Build $T_BUILD.$T_PATCH (zuletzt: ${j:-keine Antwort})."
if [ "${OPT_ROLLBACK:-true}" = true ] && [ -n "$PREV_VERSION" ] && [ "$PREV_VERSION" != "$NEW_VERSION" ]; then
  step health fehler "meldet den falschen Build – rolle zurück"
  if out="$($WR rollback "$PREV_VERSION" --message "Auto-Rollback nach fehlgeschlagener Health-Prüfung" --yes 2>&1)"; then
    printf '%s\n' "$out" | tail -5 >> "$LOG"; finish zurückgerollt "$msg Zurückgerollt auf ${PREV_VERSION:0:8}."
  fi
  printf '%s\n' "$out" | tail -10 >> "$LOG"; finish fehler "$msg Das automatische Zurückrollen ist ebenfalls fehlgeschlagen – bitte im Dashboard „Zurückrollen“ oder in Cloudflare prüfen."
fi
fail "$msg"
