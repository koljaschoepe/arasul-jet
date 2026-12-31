#!/bin/bash
set -euo pipefail

# ARASUL Firewall Setup Script
# Configures UFW for production deployment on Jetson AGX Orin
#
# Usage: sudo ./setup-firewall.sh [--ssh-port PORT] [--non-interactive] [--privat ADRESSE]
#
# --privat (J69): ein Server im Internet, der nur ueber ein privates Netz
# erreichbar ist. 80, 443, 8443 und mDNS bleiben dann fuer das Internet zu;
# offen sind SSH, die Schnittstellen des privaten Netzes und der Port, auf dem
# WireGuard selbst hoert. Die eigentliche Grenze ist die Bindung der Ports
# (scripts/lib/zugang.sh), denn Docker leitet an ufw vorbei.
#
# Default allowed ports:
#   - 80/tcp   (HTTP via Traefik)
#   - 443/tcp  (HTTPS via Traefik)
#   - 2222/tcp (SSH, configurable)
#
# All other ports are blocked from external access.
# Docker internal networking (172.30.0.0/24) is allowed.

SSH_PORT="2222"
NON_INTERACTIVE=false
PRIVAT=""

# Parse options
while [[ $# -gt 0 ]]; do
    case "$1" in
        --ssh-port)
            SSH_PORT="$2"
            shift 2
            ;;
        --privat)
            PRIVAT="${2:?--privat braucht eine Adresse}"
            shift 2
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

echo "=================================================="
echo "  ARASUL Firewall Setup (UFW)"
echo "=================================================="
echo "  SSH Port:  $SSH_PORT"
if [ -n "$PRIVAT" ]; then
    echo "  HTTP(S):   nur im privaten Netz"
else
    echo "  HTTP:      80"
    echo "  HTTPS:     443"
fi
echo "=================================================="
echo ""

# 1. Install UFW if needed
if ! command -v ufw &> /dev/null; then
    echo "[1/6] Installing UFW..."
    export DEBIAN_FRONTEND=noninteractive
    apt-get -o DPkg::Lock::Timeout=300 update -qq || true
    apt-get -o DPkg::Lock::Timeout=300 install -y -qq ufw
else
    echo "[1/6] UFW already installed"
fi

# 2. Reset UFW to clean state
echo "[2/6] Resetting UFW to default state..."
ufw --force reset

# 3. Set default policies
echo "[3/6] Setting default policies (deny incoming, allow outgoing)..."
ufw default deny incoming
ufw default allow outgoing

# 4. Allow required ports
echo "[4/6] Configuring allowed ports..."

# SSH (with rate limiting)
echo "  Allowing SSH on port $SSH_PORT (rate-limited)..."
ufw limit "$SSH_PORT/tcp" comment "SSH (rate-limited)"
# Und jeder Port, auf dem SSH in diesem Moment WIRKLICH hoert (J72). Bis 0.12.0
# galt nur die Angabe von oben: hoerte SSH noch auf dem alten, war der Server zu.
# Den alten Port nimmt ssh-umzug.sh wieder heraus, wenn er schliesst.
for port in $(ssh_hoert); do
    [ "$port" != "$SSH_PORT" ] || continue
    echo "  SSH hoert auch auf $port, bleibt offen..."
    ufw limit "$port/tcp" comment "SSH (rate-limited)"
done

if [ -n "$PRIVAT" ]; then
# Das private Netz: seine Schnittstellen ganz, und der Port von WireGuard, sonst
# schnitte `deny incoming` genau den Weg ab, ueber den Arasul erreichbar ist.
echo "  Privates Netz (${PRIVAT})..."
if [ "$PRIVAT" != "127.0.0.1" ]; then
    ufw allow to "$PRIVAT" port 80,443,8443 proto tcp comment "Arasul im privaten Netz"
fi
for schnitt in $(ip -o link show type wireguard 2>/dev/null | awk -F': ' '{ sub(/@.*/, "", $2); print $2 }') \
    $(ip -o link show 2>/dev/null | awk -F': ' '$2 ~ /^zt/ { print $2 }'); do
    ufw allow in on "$schnitt" comment "Privates Netz ${schnitt}"
    if command -v wg >/dev/null 2>&1; then
        wg_port="$(wg show "$schnitt" listen-port 2>/dev/null || true)"
        case "$wg_port" in
            ''|0|*[!0-9]*) ;;
            *) ufw allow "${wg_port}/udp" comment "WireGuard ${schnitt}" ;;
        esac
    fi
done
else
# HTTP/HTTPS for Traefik
echo "  Allowing HTTP (80)..."
ufw allow 80/tcp comment "HTTP via Traefik"

echo "  Allowing HTTPS (443)..."
ufw allow 443/tcp comment "HTTPS via Traefik"

# mDNS und Tailscale (J35, 25.09.2026). Das Geraet heisst im Firmennetz
# `arasul` und faellt auf `arasul.local` zurueck (C10) -- ohne 5353/udp gibt es
# diesen Rueckfall nach der Haertung nicht mehr. Und Tailscale ist der
# Fernzugriff des Betriebs: `deny incoming` gilt auch fuer tailscale0.
echo "  Allowing mDNS (5353/udp, arasul.local)..."
ufw allow 5353/udp comment "mDNS arasul.local"
fi
if ip link show tailscale0 >/dev/null 2>&1; then
    echo "  Allowing Tailscale interface (tailscale0)..."
    ufw allow in on tailscale0 comment "Tailscale Fernzugriff"
fi

# 5. Allow Docker internal network
echo "[5/6] Allowing Docker internal network traffic..."
# Allow all traffic from Docker bridge networks (frontend/backend/monitoring)
ufw allow from 172.30.0.0/24 comment "Docker arasul networks"
# Allow from Docker default bridge
ufw allow from 172.17.0.0/16 comment "Docker default bridge"

# 6. Configure Docker/UFW compatibility
echo "[6/6] Configuring Docker/UFW compatibility..."

# Docker bypasses UFW by default via iptables DOCKER chain.
# To prevent Docker from exposing ports past UFW, we need to
# configure /etc/docker/daemon.json
DOCKER_DAEMON="/etc/docker/daemon.json"

if [ -f "$DOCKER_DAEMON" ]; then
    # Check if iptables is already configured
    if grep -q '"iptables"' "$DOCKER_DAEMON"; then
        echo "  Docker daemon.json already has iptables config"
    else
        echo "  WARNING: Docker daemon.json exists but lacks iptables config"
        echo "  You may need to add: \"iptables\": false"
        echo "  Note: This requires restarting Docker daemon"
    fi
else
    echo "  NOTE: /etc/docker/daemon.json not found"
    echo "  Docker may bypass UFW rules for published ports"
    echo "  To fix: Remove port mappings from docker-compose.yml for internal services"
fi

# Create UFW application profile for Arasul
cat > /etc/ufw/applications.d/arasul << APPEOF
[Arasul]
title=Arasul AI Platform
description=Arasul AI Platform - HTTP/HTTPS via Traefik
ports=80,443/tcp

[Arasul-SSH]
title=Arasul SSH
description=Arasul SSH Access (non-standard port)
ports=$SSH_PORT/tcp
APPEOF

echo ""
echo "Enabling UFW..."
ufw --force enable
echo ""

echo "Current UFW status:"
ufw status verbose
echo ""

echo "=================================================="
echo "  Firewall Setup Complete"
echo "=================================================="
echo ""
echo "  Allowed ports:"
echo "    - $SSH_PORT/tcp  (SSH, rate-limited)"
if [ -n "$PRIVAT" ]; then
    echo "    - 80, 443, 8443  (nur im privaten Netz)"
else
    echo "    - 80/tcp         (HTTP)"
    echo "    - 443/tcp        (HTTPS)"
fi
echo "    - 172.30.0.0/24  (Docker internal)"
echo ""
echo "  Blocked services (internal only):"
echo "    - PostgreSQL (5432)"
echo "    - Ollama (11434)"
echo "    - Metrics (9100)"
echo ""
echo "  IMPORTANT: Remove external port mappings from"
echo "  docker-compose.yml for internal-only services."
echo "=================================================="
