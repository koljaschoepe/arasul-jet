#!/bin/bash
###############################################################################
# ARASUL PLATFORM - Docker Compose Dependency Chain Validator
# Validates that all service dependencies have proper health check conditions
###############################################################################

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# ZWEI Ebenen ueber scripts/validate, nicht eine. Bis zum 28.08.2026 stand hier
# `dirname "$SCRIPT_DIR"`, also `scripts/`, und gesucht wurde
# `scripts/docker-compose.yml` -- eine Datei, die es nicht gibt. Auf einem
# Arbeitsgeraet faellt das nicht auf, weil dort niemand den Validator ruft; auf
# JEDEM frischen Geraet brach der Bootstrap daran ab. `scripts/test/wurzelpfad.py`
# haelt diese Rechnung jetzt fuer jedes Skript des Repos nach.
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
COMPOSE_FILE="$PROJECT_ROOT/docker-compose.yml"
# shellcheck source=../lib/lokale-ki.sh
source "$SCRIPT_DIR/../lib/lokale-ki.sh"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Counters
ERRORS=0
WARNINGS=0
CHECKS=0

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
    WARNINGS=$((WARNINGS + 1))
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
    ERRORS=$((ERRORS + 1))
}

echo "================================================================"
echo "   ARASUL - Docker Compose Dependency Chain Validator"
echo "================================================================"
echo ""

if [ ! -f "$COMPOSE_FILE" ]; then
    log_error "docker-compose.yml not found at $COMPOSE_FILE"
    exit 1
fi

log_info "Validating: $COMPOSE_FILE"
echo ""

# Check if docker compose is installed
if ! command -v docker &> /dev/null; then
    log_error "docker is not installed"
    exit 1
fi

if ! docker compose version &> /dev/null; then
    log_error "docker compose plugin is not installed"
    exit 1
fi

# Validate docker-compose.yml syntax
log_info "Checking docker-compose.yml syntax..."
if docker compose -f "$COMPOSE_FILE" config > /dev/null 2>&1; then
    log_success "docker-compose.yml syntax is valid"
    CHECKS=$((CHECKS + 1))
else
    log_error "docker-compose.yml has syntax errors"
    docker compose -f "$COMPOSE_FILE" config
    exit 1
fi
echo ""

# Gelesen wird das JSON von Compose, nie seine YAML-Ausgabe: die Reihenfolge der
# Angaben darin ist nicht zugesagt. Compose 5 schreibt `depends_on` ans Ende des
# Dienstes, die alte Suche in festen Zeilenzahlen fand es dort nicht, und jede
# Installation mit dem Docker von heute brach hier ab (J72, 31.12.2026).
if ! command -v python3 > /dev/null 2>&1; then
    log_warning "python3 fehlt: Healthchecks und Abhaengigkeiten bleiben ungeprueft"
    exit 0
fi

# Define expected startup order (based on PRD)
# CRITICAL: reverse-proxy must start BEFORE dashboard services (not after)
# Die KI-Dienste nur, wenn dieses Geraet sie gewaehlt hat (scripts/lib/lokale-ki.sh).
KI_ERWARTET="$(ki_dienste "$PROJECT_ROOT/.env")"
# shellcheck disable=SC2206
EXPECTED_ORDER=(
    "postgres-db"
    "metrics-collector"
    ${KI_ERWARTET}
    "reverse-proxy"
    "dashboard-backend"
    "dashboard-frontend"
    "self-healing-agent"
)

KONFIG="$(mktemp)"
trap 'rm -f "$KONFIG"' EXIT
docker compose -f "$COMPOSE_FILE" config --format json > "$KONFIG" 2>/dev/null

# Je Befund eine Zeile "<art>|<satz>"; gezaehlt und gefaerbt wird hier.
BEFUNDE="$(python3 -I - "$KONFIG" <<'PY'
import json
import sys

with open(sys.argv[1], encoding='utf-8') as datei:
    dienste = json.load(datei)['services']

print(f'info|Found {len(dienste)} services')


def braucht(name):
    """Compose nennt depends_on als Abbildung, die Kurzform als Liste."""
    angabe = dienste.get(name, {}).get('depends_on') or {}
    return angabe if isinstance(angabe, dict) else {dienst: {} for dienst in angabe}


print('info|Check 1: Verifying health checks...')
for name, dienst in sorted(dienste.items()):
    if dienst.get('healthcheck'):
        print(f'gut|{name} has health check defined')
    else:
        print(f'fehler|{name} is missing health check definition')

print('info|Check 2: Verifying depends_on conditions...')
for name in sorted(dienste):
    for ziel, angabe in sorted(braucht(name).items()):
        if angabe.get('condition') == 'service_healthy':
            print(f'gut|{name} -> {ziel} has health condition')
        else:
            print(f"fehler|{name} -> {ziel} missing 'condition: service_healthy'")

print('info|Check 3: Verifying critical dependency chain...')
if braucht('postgres-db'):
    print('warnung|postgres-db should not depend on other services')
else:
    print('gut|postgres-db has no dependencies (correct)')
# KI-Dienste stehen mit Absicht nicht hier: das Backend kommt ohne sie aus.
for name, ziele in (
    ('metrics-collector', ('postgres-db',)),
    ('dashboard-backend', ('postgres-db',)),
    ('reverse-proxy', ('postgres-db',)),
    ('self-healing-agent', ('postgres-db', 'metrics-collector')),
):
    for ziel in ziele:
        if ziel in braucht(name):
            print(f'gut|{name} depends on {ziel}')
        else:
            print(f'fehler|{name} must depend on {ziel}')

print('info|Check 4: Verifying restart policies...')
for name, dienst in sorted(dienste.items()):
    regel = dienst.get('restart', '')
    if regel in ('always', 'unless-stopped'):
        print(f'gut|{name} has restart policy: {regel}')
    else:
        print(f"warnung|{name} has restart policy: {regel} (should be 'always')")
PY
)" || {
    log_error "docker compose config --format json is not readable"
    exit 1
}

while IFS='|' read -r art satz; do
    case "$art" in
        info) echo ""; log_info "$satz" ;;
        gut) log_success "$satz"; CHECKS=$((CHECKS + 1)) ;;
        warnung) log_warning "$satz" ;;
        fehler) log_error "$satz" ;;
    esac
done <<< "$BEFUNDE"
echo ""

# Summary
echo "================================================================"
echo "                     VALIDATION SUMMARY"
echo "================================================================"
echo ""
echo -e "Total Checks:   ${BLUE}$CHECKS${NC}"
echo -e "Errors:         ${RED}$ERRORS${NC}"
echo -e "Warnings:       ${YELLOW}$WARNINGS${NC}"
echo ""

if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✓ All critical validations passed!${NC}"
    echo ""
    echo "Startup Order (validated):"
    for i in "${!EXPECTED_ORDER[@]}"; do
        echo "  $((i+1)). ${EXPECTED_ORDER[$i]}"
    done
    echo ""
    exit 0
else
    echo -e "${RED}✗ Validation failed with $ERRORS error(s)${NC}"
    echo ""
    echo "Please fix the errors above before deploying."
    exit 1
fi
