#!/bin/bash
set -euo pipefail

# ARASUL SSH Hardening Script
# Secures SSH for production deployment
#
# Usage: sudo ./harden-ssh.sh [--port PORT] [--no-fail2ban] [--non-interactive]
#
# Actions:
#   1. Require an SSH key for the installing user
#   2. Move SSH to the new port with key-only login, no root, MaxAuthTries 3.
#      The old port stays as it was until that user has logged in over the new
#      one from another machine (scripts/security/ssh-umzug.sh, J72).
#   3. Install and configure fail2ban
#
# Rueckgabe: 0 = gehaertet, 1 = nichts geaendert (die letzte Zeile sagt, warum),
# 3 = SSH gehaertet, aber fail2ban fehlt.

SSH_PORT=2222
INSTALL_FAIL2BAN=true
NON_INTERACTIVE=false

# Parse options
while [[ $# -gt 0 ]]; do
    case "$1" in
        --port)
            SSH_PORT="$2"
            shift 2
            ;;
        --no-fail2ban)
            INSTALL_FAIL2BAN=false
            shift
            ;;
        --non-interactive)
            NON_INTERACTIVE=true
            shift
            ;;
        *)
            shift
            ;;
    esac
done

# Check root
if [ "$(id -u)" -ne 0 ]; then
    echo "ERROR: This script must be run as root (sudo)"
    exit 1
fi

PATH="$PATH:/usr/sbin:/sbin"
# shellcheck source=ssh-umzug.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/ssh-umzug.sh"

case "$SSH_PORT" in
    ''|*[!0-9]*) echo "SSH_PORT '${SSH_PORT}' ist keine Zahl"; exit 1 ;;
esac
if [ ! -f "$SSHD_KONFIG" ] || ! command -v sshd >/dev/null 2>&1; then
    echo "Hier laeuft kein SSH-Server (${SSHD_KONFIG} oder sshd fehlt)"
    exit 1
fi

echo "=================================================="
echo "  ARASUL SSH Hardening"
echo "=================================================="
echo "  SSH Port:      $SSH_PORT"
echo "  Fail2ban:      $INSTALL_FAIL2BAN"
echo "=================================================="
echo ""

echo "[1/3] Checking SSH key..."
# Check that at least one SSH key exists for the user
#
# Der Mensch, der installiert, und nicht `$HOME` (J35, 25.09.2026): unter
# `sudo` zeigt `$HOME` auf Ubuntu nach /root, die Pruefung fand dort nie einen
# Schluessel und brach ab. Und `AllowUsers` nennt denselben Menschen statt fest
# `arasul` -- auf einem Geraet, dessen Konto anders heisst, hatte die Haertung
# sonst genau den ausgesperrt, der sie gerade laufen liess.
ARASUL_USER="${ARASUL_SSH_USER:-${SUDO_USER:-arasul}}"
ARASUL_HOME="$(getent passwd "$ARASUL_USER" 2>/dev/null | cut -d: -f6)"
ARASUL_HOME="${ARASUL_HOME:-/home/${ARASUL_USER}}"
if [ ! -f "$ARASUL_HOME/.ssh/authorized_keys" ] || [ ! -s "$ARASUL_HOME/.ssh/authorized_keys" ]; then
    echo ""
    echo "WARNING: No SSH authorized_keys found for user '${ARASUL_USER}' (${ARASUL_HOME}/.ssh)!"
    echo "  You MUST add an SSH key before disabling password auth."
    echo "  Run: ssh-copy-id ${ARASUL_USER}@<geraet>"
    echo "  Then re-run this script."
    echo ""
    if [ "$NON_INTERACTIVE" = true ]; then
        echo "SSH-Haertung uebersprungen: ${ARASUL_USER} hat keinen SSH-Schluessel in ${ARASUL_HOME}/.ssh/authorized_keys -- ohne ihn sperrte das Abschalten der Passwort-Anmeldung jeden aus"
        exit 1
    fi
    read -rp "Continue anyway? (y/N): " CONFIRM
    if [ "$CONFIRM" != "y" ] && [ "$CONFIRM" != "Y" ]; then
        echo "Aborted."
        exit 1
    fi
fi

# 2. Der Umzug. Geht etwas schief, gilt die alte Einstellung wieder.
echo "[2/3] Moving SSH to port $SSH_PORT (key-only, no root)..."
cat > "$SSH_BANNER" << 'BANNEREOF'
*********************************************************************
*                                                                   *
*   ARASUL AI Platform - Authorized Access Only                     *
*                                                                   *
*   This system is for authorized use only. All activities           *
*   are monitored and logged. Unauthorized access attempts           *
*   will be reported.                                                *
*                                                                   *
*********************************************************************
BANNEREOF

if ! ssh_umziehen "$SSH_PORT" "$ARASUL_USER"; then
    exit 1
fi
ALTE_PORTS="$(_stand ALT)"
echo "  SSH antwortet auf Port ${SSH_PORT}: nur Schluessel, nur ${ARASUL_USER}"
if [ -n "$ALTE_PORTS" ]; then
    echo "  Port ${ALTE_PORTS} bleibt offen wie bisher, bis sich ${ARASUL_USER} von einem anderen Rechner"
    echo "  ueber ${SSH_PORT} angemeldet hat. Danach schliesst er von selbst."
fi

# 3. Fail2ban. NACH dem Umzug: scheitert hier etwas (kein Netz, Paketverwaltung
# besetzt), ist SSH trotzdem in einem Stand, der stimmt.
FAIL2BAN_FEHLT=false
if [ "$INSTALL_FAIL2BAN" = true ]; then
    echo "[3/3] Installing and configuring fail2ban..."
    if ! command -v fail2ban-client &> /dev/null; then
        # Auf einem frischen Server aktualisiert sich das System gerade selbst.
        export DEBIAN_FRONTEND=noninteractive
        apt-get -o DPkg::Lock::Timeout=300 update -qq || true
        apt-get -o DPkg::Lock::Timeout=300 install -y -qq fail2ban || FAIL2BAN_FEHLT=true
    fi
    if [ "$FAIL2BAN_FEHLT" = false ]; then
        _fail2ban_regel "${SSH_PORT}${ALTE_PORTS:+,${ALTE_PORTS// /,}}"
        if systemctl enable --quiet fail2ban && systemctl restart fail2ban; then
            echo "  Fail2ban configured: 3 retries, 1h ban"
        else
            FAIL2BAN_FEHLT=true
        fi
    fi
else
    echo "[3/3] Skipping fail2ban installation (--no-fail2ban)"
fi

echo ""
echo "=================================================="
echo "  SSH Hardening Complete"
echo "=================================================="
echo "  Port:             $SSH_PORT"
echo "  Password Auth:    DISABLED"
echo "  Root Login:       DISABLED"
echo "  Max Auth Tries:   3"
echo ""
echo "  Test the new login in a NEW terminal, from another machine:"
echo "    ssh -p $SSH_PORT ${ARASUL_USER}@<geraet>"
echo "=================================================="
if [ "$FAIL2BAN_FEHLT" = true ]; then
    echo "fail2ban liess sich nicht einrichten: sudo apt-get install -y fail2ban"
    exit 3
fi
