#!/bin/bash
###############################################################################
# ARASUL PLATFORM - Der Export fuer die Hilfe, am Geraet
#
# Dieselbe Datei wie unter Verwaltung -> Geraet -> Hilfe, fuer den Fall, dass
# die Oberflaeche nicht antwortet. Was hineindarf, entscheidet EINE Stelle:
# apps/dashboard-backend/src/services/hilfe/ (feste Saetze, Zahlen, Zeitpunkte;
# keine Protokollzeile, kein Name, kein Geheimnis). Dieses Skript ergaenzt nichts.
#
# Aufruf: ./scripts/util/export-support-logs.sh [--output=ORDNER]
###############################################################################
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ZIEL="$PROJECT_ROOT/data"
for arg in "$@"; do
  case "$arg" in
    --output=*) ZIEL="${arg#*=}" ;;
    --help | -h) echo "Aufruf: $0 [--output=ORDNER]   (Vorgabe: data)"; exit 0 ;;
    *) echo "Unbekannte Angabe: $arg" >&2; exit 2 ;;
  esac
done
mkdir -p "$ZIEL"
ZIEL="$(cd "$ZIEL" && pwd)"
cd "$PROJECT_ROOT"

umask 077
DATEI="$ZIEL/arasul-hilfe-$(date -u +%Y%m%d-%H%M).txt"
ENTWURF="$(mktemp "$ZIEL/.arasul-hilfe.XXXXXX")"
trap 'rm -f "$ENTWURF"' EXIT
vollstaendig() { [ "$(head -n 1 "$ENTWURF")" = 'Arasul: Export für die Hilfe' ]; }

docker compose exec -T dashboard-backend node src/cli/hilfeExport.js > "$ENTWURF" 2>/dev/null || true
if ! vollstaendig; then
  # Der Server der Verwaltung laeuft nicht. Ein eigener, kurzer Lauf aus
  # demselben Image, mit dem Zugang zu Docker am docker-proxy vorbei, denn auch
  # der kann stehen. Die Gruppe des Sockets heisst auf jedem Rechner anders.
  echo "Die Verwaltung antwortet nicht, der Export entsteht ohne sie."
  DOCKER_GID="$(stat -c %g /var/run/docker.sock)" docker compose run --rm --no-deps -T --pull never \
    -v /var/run/docker.sock:/var/run/docker.sock -e DOCKER_HOST=/var/run/docker.sock \
    dashboard-backend node src/cli/hilfeExport.js > "$ENTWURF" 2>/dev/null || true
fi
if ! vollstaendig; then
  echo "Der Export ließ sich nicht erzeugen. Läuft Docker? Prüfen Sie: docker compose ps" >&2
  exit 1
fi
mv "$ENTWURF" "$DATEI"

echo "Der Export für die Hilfe liegt hier: $DATEI"
echo "Ansehen vor dem Verschicken: less $DATEI"

# Fruehere Fassungen legten Archive mit Protokollzeilen an.
ALTE="$(find "$PROJECT_ROOT/data" -maxdepth 2 -name 'support-logs-*.tar.gz' -o -maxdepth 2 -name 'arasul-diagnostics-*.tar.gz' 2>/dev/null || true)"
if [ -n "$ALTE" ]; then
  echo
  echo "Ältere Archive bitte nicht mehr verschicken, in ihnen können Namen und Zugangsdaten stehen:"
  echo "$ALTE"
fi
