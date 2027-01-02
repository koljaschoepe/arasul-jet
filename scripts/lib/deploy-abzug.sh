#!/bin/bash
# =============================================================================
# Der Datenbankabzug vor einem Deploy (Entwicklungsweg, J87)
# =============================================================================
# Aufruf: source "${SCRIPT_DIR}/../lib/deploy-abzug.sh"   (deploy-local.sh)
#
# Bis J87 lag er als `pre-deploy_*.sql` im Klartext und fuer immer da. Jetzt ist
# er mit dem Sicherungsschluessel des Geraets verschluesselt und entfaellt nach
# DEPLOY_ABZUG_TAGE. DIE ALTEN KLARTEXTDATEIEN FASST NIEMAND AN: darueber
# entscheidet der Inhaber, und sie tragen einen anderen Namen.
#
# Lesen:
#   openssl enc -d -aes-256-cbc -pbkdf2 -in <datei> \
#     -pass file:config/secrets/backup_encryption_key | gunzip
# =============================================================================
DEPLOY_ABZUG_TAGE=14

deploy_abzug() { # ziel schluesseldatei
  [ -s "$2" ] || { echo "Der Sicherungsschluessel fehlt: $2" >&2; return 1; }
  if (
    set -o pipefail
    umask 077
    mkdir -p "$(dirname "$1")" || exit 1
    docker exec postgres-db pg_dump -U arasul arasul_db 2>/dev/null | gzip \
      | openssl enc -aes-256-cbc -pbkdf2 -salt -out "$1" -pass "file:$2" || exit 1
    # Ein Abzug zaehlt erst, wenn er sich lesen laesst und vollstaendig ist.
    openssl enc -d -aes-256-cbc -pbkdf2 -in "$1" -pass "file:$2" | gunzip | tail -n 20 \
      | grep 'PostgreSQL database dump complete' >/dev/null
  ); then return 0; fi
  rm -f "$1"
  return 1
}

deploy_abzuege_ablaufen() { # ordner
  find "$1" -maxdepth 1 -type f -name 'pre-deploy_*.sql.gz.enc' -mtime "+$((DEPLOY_ABZUG_TAGE - 1))" -delete
}
