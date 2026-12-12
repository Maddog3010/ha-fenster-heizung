#!/usr/bin/env bash
# Statistik-Worker aktualisieren: Anmeldung, Migration, Deploy und Kontrolle in einem Lauf.
#
# Aufruf (im Ordner statistik-worker):
#   ./update-worker.sh                 # Standard: Migrationen Build 19 und 20, Deploy, Kontrolle
#   ./update-worker.sh --nur-pruefen   # nichts ändern, nur Anmeldung und Health prüfen
#   ./update-worker.sh --ohne-migration
#   ./update-worker.sh --migration migrate-build20.sql [weitere.sql ...]
#   ./update-worker.sh --ja            # keine Rückfrage vor Migration/Deploy
#
# Die Anmeldung bei Cloudflare läuft über "wrangler login": Es öffnet sich der Browser,
# dort einmal "Allow" klicken. Das Skript kennt und speichert keine Zugangsdaten.
set -euo pipefail
cd "$(dirname "$0")"

STATS_URL="${STATS_URL:-https://stats.stromwaerme.dev}"
ERWARTET_BUILD="${ERWARTET_BUILD:-20}"
DB_NAME="stats"
MIGRATIONEN=("migrate-build19.sql" "migrate-build20.sql")
NUR_PRUEFEN=0; OHNE_MIGRATION=0; JA=0

while [ $# -gt 0 ]; do
  case "$1" in
    --nur-pruefen) NUR_PRUEFEN=1 ;;
    --ohne-migration) OHNE_MIGRATION=1 ;;
    --ja) JA=1 ;;
    --migration) shift; MIGRATIONEN=(); while [ $# -gt 0 ] && [[ "$1" != --* ]]; do MIGRATIONEN+=("$1"); shift; done; continue ;;
    -h|--help) sed -n '2,13p' "$0"; exit 0 ;;
    *) echo "Unbekannte Option: $1 (siehe --help)"; exit 2 ;;
  esac
  shift
done

ok()   { printf '\033[32m✔\033[0m %s\n' "$*"; }
info() { printf '\033[36m➜\033[0m %s\n' "$*"; }
fehl() { printf '\033[31m✘ %s\033[0m\n' "$*"; exit 1; }
frage() { [ "$JA" = 1 ] && return 0; read -r -p "$1 [j/N] " a; [[ "$a" =~ ^[jJyY] ]]; }

# 1) Voraussetzungen
command -v node >/dev/null || fehl "Node.js fehlt (https://nodejs.org, Version 18 oder neuer)."
command -v npx  >/dev/null || fehl "npx fehlt (kommt mit Node.js)."
command -v curl >/dev/null || fehl "curl fehlt."
[ -f wrangler.toml ] || fehl "wrangler.toml nicht gefunden – im Ordner statistik-worker starten."
if grep -q "HIER-DIE-ID" wrangler.toml; then
  fehl "In wrangler.toml steht noch der Platzhalter bei database_id. Deine echte D1-ID eintragen (npx wrangler d1 list)."
fi
for f in "${MIGRATIONEN[@]}"; do [ "$OHNE_MIGRATION" = 1 ] || [ -f "$f" ] || fehl "Migrationsdatei $f fehlt (git pull?)."; done
ok "Voraussetzungen in Ordnung"

# 2) Anmeldung (nur wenn nötig)
WR="npx --yes wrangler"
if $WR whoami 2>&1 | grep -qiE "You are logged in|associated with the email"; then
  ok "Bei Cloudflare angemeldet"
else
  info "Nicht angemeldet – der Browser öffnet sich, bitte dort „Allow“ wählen …"
  $WR login
  $WR whoami 2>&1 | grep -qiE "You are logged in|associated with the email" || fehl "Anmeldung fehlgeschlagen."
  ok "Anmeldung erfolgreich"
fi

# 3) Nur prüfen
health() {
  local j; j=$(curl -fsS --max-time 15 "$STATS_URL/health" 2>/dev/null) || return 1
  echo "$j"
}
if [ "$NUR_PRUEFEN" = 1 ]; then
  j=$(health) || fehl "Health-Aufruf an $STATS_URL fehlgeschlagen."
  info "Antwort: $j"
  echo "$j" | grep -q "\"build\":$ERWARTET_BUILD" && ok "Worker läuft auf Build $ERWARTET_BUILD" || fehl "Worker meldet nicht Build $ERWARTET_BUILD."
  exit 0
fi

# 4) Migration (wiederholbar: IF NOT EXISTS bzw. „duplicate column name“ heißt, dass die Spalte schon da ist)
if [ "$OHNE_MIGRATION" = 0 ]; then
  frage "Migration ${MIGRATIONEN[*]} auf der Remote-Datenbank '$DB_NAME' ausführen?" || fehl "Abgebrochen."
  for f in "${MIGRATIONEN[@]}"; do
    info "Migration $f …"
    if out=$($WR d1 execute "$DB_NAME" --remote --yes --file="$f" 2>&1); then
      echo "$out"
    elif echo "$out" | grep -qi "duplicate column name"; then
      ok "$f war schon eingespielt (Spalte vorhanden)"
    else
      echo "$out"; fehl "Migration $f fehlgeschlagen."
    fi
  done
  ok "Migration erledigt"
fi

# 5) Deploy
frage "Worker jetzt deployen?" || fehl "Abgebrochen."
$WR deploy || fehl "Deploy fehlgeschlagen."
ok "Deploy erledigt"

# 6) Kontrolle (kurz warten, bis die neue Version überall aktiv ist)
info "Kontrolliere $STATS_URL/health …"
for i in 1 2 3 4 5 6; do
  j=$(health) || j=""
  if echo "$j" | grep -q "\"build\":$ERWARTET_BUILD"; then
    ok "Worker meldet Build $ERWARTET_BUILD: $j"
    w=$(curl -fsS --max-time 15 "$STATS_URL/v1/wishes" 2>/dev/null || true)
    echo "$w" | grep -q '"ok":true' && ok "Wunschliste erreichbar" || info "Wunschliste noch nicht erreichbar: $w"
    echo
    echo "Als Nächstes: im Dashboard (dash.stromwaerme.dev) Reiter „System“ prüfen – die rote Warnung muss weg sein."
    echo "Danach erst die Integration (Beta/next) hochladen."
    exit 0
  fi
  sleep 5
done
fehl "Health meldet nicht Build $ERWARTET_BUILD (zuletzt: ${j:-keine Antwort}). Deploy im richtigen Ordner? Siehe Anleitung."
