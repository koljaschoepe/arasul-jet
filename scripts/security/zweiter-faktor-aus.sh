#!/bin/bash
###############################################################################
# Arasul Platform - Zweiten Faktor einer Person ausschalten
# Fuer den Fall, dass das Telefon mit der Authenticator-App weg ist und kein
# Wiederherstellungscode mehr da. Danach genuegen Benutzername und Passwort; der
# zweite Faktor laesst sich in den Einstellungen neu einrichten.
# Beendet alle Sitzungen dieser Person. Braucht Zugang zum Server selbst.
#
# Aufruf:
#   ./scripts/security/zweiter-faktor-aus.sh <benutzername oder e-mail>
###############################################################################

set -euo pipefail

USERNAME="${1:-}"
CONTAINER="${ARASUL_BACKEND_CONTAINER:-dashboard-backend}"
EINSTIEG="/app/apps/dashboard-backend/src/cli/zweiterFaktor.js"

if [ -z "$USERNAME" ]; then
  echo "Aufruf: $0 <benutzername oder e-mail>"
  exit 1
fi

LAUFEND=$(docker ps --format '{{.Names}}' 2>/dev/null || true)
if ! grep -qx "$CONTAINER" <<<"$LAUFEND"; then
  echo "FEHLER: Der Container $CONTAINER laeuft nicht."
  echo "Starten mit: docker compose up -d dashboard-backend"
  exit 1
fi

ANTWORT=$(docker exec "$CONTAINER" node "$EINSTIEG" "$USERNAME" 2>/dev/null) || true

case "$ANTWORT" in
  *'"ok":true'*'"warAn":true'*)
    echo "Zweiter Faktor ausgeschaltet fuer: $USERNAME"
    echo "Alle Sitzungen beendet. Anmelden geht jetzt mit Benutzername und Passwort."
    echo "Danach neu einrichten: Einstellungen > Zweiter Faktor"
    ;;
  *'"ok":true'*)
    echo "Fuer $USERNAME war kein zweiter Faktor an."
    echo "Passwort vergessen? ./arasul reset-password $USERNAME"
    ;;
  *)
    echo "FEHLER: ${ANTWORT:-keine Antwort vom Backend}"
    exit 1
    ;;
esac
