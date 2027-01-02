#!/bin/bash
###############################################################################
# ARASUL PLATFORM - Interaktives Setup
# Generiert eine produktionsreife .env Datei
# Sprache: Deutsch
#
# Aufruf:
#   ./scripts/interactive_setup.sh                    # Interaktiv
#   ADMIN_PASSWORD=... ./scripts/interactive_setup.sh --non-interactive
#   ARASUL_NETZNAME=werkstatt ADMIN_PASSWORD=... ./scripts/interactive_setup.sh -n
###############################################################################

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
BOLD='\033[1m'
DIM='\033[2m'
NC='\033[0m'

# Non-interactive mode
NON_INTERACTIVE=false
if [ "${1:-}" = "--non-interactive" ] || [ "${1:-}" = "-n" ]; then
    NON_INTERACTIVE=true
fi

# Cleanup on Ctrl+C - partielle Dateien entfernen
# shellcheck source=lib/lokale-ki.sh
source "${PROJECT_ROOT}/scripts/lib/lokale-ki.sh"
# shellcheck source=lib/zugang.sh
source "${PROJECT_ROOT}/scripts/lib/zugang.sh"
# shellcheck source=lib/startpasswort.sh
source "${PROJECT_ROOT}/scripts/lib/startpasswort.sh"
# shellcheck source=lib/abbruch.sh
source "${PROJECT_ROOT}/scripts/lib/abbruch.sh"
abbruch_melden_an

SETUP_ENV_WRITTEN=false
cleanup_on_abort() {
    echo ""
    # Always remove partial tmp file (atomic write pattern)
    rm -f "${PROJECT_ROOT}/.env.tmp"
    if [ "$SETUP_ENV_WRITTEN" = true ]; then
        echo -e "${YELLOW}Setup abgebrochen. .env bleibt unveraendert.${NC}"
    else
        echo -e "${YELLOW}Setup abgebrochen. Keine Aenderungen vorgenommen.${NC}"
    fi
    exit 1
}
trap cleanup_on_abort INT

# Rotate .env.backup.* files, keeping only the latest N
rotate_backups() {
    local keep="${1:-5}"
    local backups
    mapfile -t backups < <(ls -1t "${PROJECT_ROOT}/.env.backup."* 2>/dev/null || true)
    if [ "${#backups[@]}" -gt "$keep" ]; then
        local i
        for ((i = keep; i < ${#backups[@]}; i++)); do
            rm -f "${backups[$i]}"
        done
    fi
}

# =============================================================================
# Hilfsfunktionen
# =============================================================================

print_header() {
    echo ""
    echo -e "${BOLD}══════════════════════════════════════════════════════${NC}"
    echo -e "${BOLD}  ARASUL PLATFORM - Ersteinrichtung${NC}"
    echo -e "${BOLD}══════════════════════════════════════════════════════${NC}"
    echo ""
}

print_step() {
    local step="$1"
    local total="$2"
    local title="$3"
    schritt "${step}/${total} ${title}"
    echo ""
    echo -e "${BLUE}  Schritt ${step}/${total}: ${title}${NC}"
    echo -e "${DIM}  $(printf '─%.0s' {1..40})${NC}"
}

print_ok() {
    echo -e "  ${GREEN}✓${NC} $1"
}

print_warn() {
    echo -e "  ${YELLOW}!${NC} $1"
}

print_err() {
    echo -e "  ${RED}✗${NC} $1"
}

log_debug() {
    [ "${LOG_LEVEL:-}" = "debug" ] && echo -e "  ${DIM}[DEBUG]${NC} $1" >&2 || true
}

log_warn() {
    echo -e "  ${YELLOW}[WARN]${NC} $1" >&2
}

# Die Eingaben stehen in `wert=$(prompt_...)`: auf stdout kommt nur die Antwort,
# Frage und Hinweis gehen nach stderr. Bis 0.24.0 landeten sie mit im Wert, und
# zu sehen war nichts (J89).
# Passwort-Eingabe mit Validierung
prompt_password() {
    local prompt="$1"
    local min_length="${2:-8}"
    local password confirm grund

    while true; do
        echo -n -e "  ${BLUE}${prompt}:${NC} " >&2
        IFS= read -rs password || { echo "" >&2; print_err "Keine Eingabe moeglich. Ohne Tastatur: ADMIN_PASSWORD setzen und --non-interactive" >&2; return 1; }
        echo "" >&2

        if ! grund="$(passwort_pruefen "$password" "$min_length")"; then
            print_err "$grund" >&2
            continue
        fi

        echo -n -e "  ${BLUE}Passwort bestaetigen:${NC} " >&2
        IFS= read -rs confirm || confirm=''
        echo "" >&2

        if [ "$password" != "$confirm" ]; then
            print_err "Passwoerter stimmen nicht ueberein" >&2
            continue
        fi

        printf '%s\n' "$password"
        return 0
    done
}

# Eingabe mit Default-Wert
prompt_with_default() {
    local prompt="$1"
    local default="$2"
    local value=""

    echo -n -e "  ${BLUE}${prompt}${NC} [${default}]: " >&2
    read -r value || value=''
    echo "${value:-$default}"
}

# Auswahl-Menue (gibt den ausgewaehlten Wert zurueck)
prompt_select() {
    local prompt="$1"
    shift
    local options=("$@")

    for i in "${!options[@]}"; do
        local label="${options[$i]}"
        if [ "$i" -eq 0 ]; then
            echo -e "  [${GREEN}$((i+1))${NC}] ${label} ${DIM}(Empfohlen)${NC}" >&2
        else
            echo -e "  [${GREEN}$((i+1))${NC}] ${label}" >&2
        fi
    done
    echo "" >&2
    echo -n -e "  ${BLUE}${prompt}${NC} [1]: " >&2
    local choice
    read -r choice || choice=''
    choice="${choice:-1}"

    if [ "$choice" -ge 1 ] 2>/dev/null && [ "$choice" -le "${#options[@]}" ] 2>/dev/null; then
        echo "$((choice-1))"
    else
        echo "0"
    fi
}

# Ja/Nein Prompt
prompt_confirm() {
    local prompt="$1"
    local default="${2:-j}"

    if [ "$default" = "j" ]; then
        echo -n -e "  ${BLUE}${prompt}${NC} [J/n]: "
    else
        echo -n -e "  ${BLUE}${prompt}${NC} [j/N]: "
    fi
    local answer
    read -r answer || answer=''
    answer="${answer:-$default}"

    case "$answer" in
        [jJyY]*) return 0 ;;
        *) return 1 ;;
    esac
}

# =============================================================================
# Secret-Generierung
# =============================================================================

# Abgeschnitten wird NACH dem Rohr, nicht darin. `... | head -c N` laesst den
# Erzeuger in ein geschlossenes Rohr weiterschreiben; unter `pipefail` ist der
# Rueckgabewert dann 141, und `set -e` beendet den Assistenten mitten in der
# Schluesselerzeugung. Hier reicht die Ausgabe zwar nie an den Rohrpuffer
# heran, aber die Form ist dieselbe, und `${wert:0:N}` kostet nichts.
generate_secret() {
    local length="${1:-32}"
    local roh
    roh=$(openssl rand -hex "$length" 2>/dev/null || \
        head -c "$((length*2))" /dev/urandom | xxd -p | tr -d '\n')
    printf '%s' "${roh:0:$((length*2))}"
}

generate_password() {
    local length="${1:-24}"
    local pw
    pw=$(openssl rand -base64 "$((length * 2))" 2>/dev/null | tr -d '/+=\n')
    pw="${pw:0:$length}"
    if [ -n "$pw" ] && [ ${#pw} -ge "$length" ]; then
        echo "$pw"
    else
        local ersatz
        ersatz=$(head -c "$((length * 2))" /dev/urandom | base64 | tr -d '/+=\n')
        printf '%s' "${ersatz:0:$length}"
    fi
}

generate_bcrypt_hash() {
    local password="$1"

    # Methode 1: htpasswd (am haeufigsten verfuegbar)
    log_debug "Trying bcrypt hash with htpasswd..."
    if command -v htpasswd &>/dev/null; then
        local result
        # `htpasswd` schreibt die Kennung 2y. Das Verfahren ist dasselbe wie 2b,
        # aber die bcrypt-Bibliothek des Backends weist 2y ab: nach einer frischen
        # Installation waere jede Anmeldung falsch (J66).
        result=$(htpasswd -nbB -C 12 "" "$password" 2>/dev/null | cut -d: -f2 | sed 's/^[$]2y[$]/$2b$/') || result=''
        if [ -n "$result" ]; then
            echo "$result"
            return
        fi
    fi
    log_debug "htpasswd not available or failed"

    # Methode 2: Python3 bcrypt (Passwort via stdin, keine Shell-Interpolation)
    log_debug "Trying bcrypt hash with python3 bcrypt..."
    if command -v python3 &>/dev/null && python3 -c "import bcrypt" 2>/dev/null; then
        local result
        result=$(printf '%s' "$password" | python3 -c "import sys,bcrypt; pw=sys.stdin.buffer.read(); print(bcrypt.hashpw(pw, bcrypt.gensalt(12)).decode())" 2>/dev/null) || result=''
        if [ -n "$result" ]; then
            echo "$result"
            return
        fi
    fi
    log_debug "python3 bcrypt not available or failed"

    # Methode 3: node.js mit bcryptjs
    log_debug "Trying bcrypt hash with node bcryptjs..."
    if command -v node &>/dev/null; then
        local result
        result=$(node -e "try{const b=require('bcryptjs');process.stdout.write(b.hashSync(process.argv[1],12))}catch(e){process.exit(1)}" "$password" 2>/dev/null) || result=''
        if [ -n "$result" ]; then
            echo "$result"
            return
        fi
    fi
    log_debug "node bcryptjs not available or failed"

    # Kein Werkzeug auf diesem Rechner: auf einem frischen Server der Normalfall
    # und kein Fehler. Den Hash erzeugt dann der Bootstrap im Backend-Container
    # (`init_admin_user` im Skript `arasul`), und DORT wird gemeldet, wenn auch das
    # nicht geht. Bis 0.20.0 stand hier "All bcrypt hash methods failed", davor lud
    # ein vierter Weg node:20-alpine samt npm-Paket aus dem Netz (J88).
    echo "GENERATE_ON_FIRST_START"
}

# =============================================================================
# Hardware-Erkennung (nutzt detect-platform.sh)
# =============================================================================

detect_hardware() {
    local detect_script="${SCRIPT_DIR}/setup/detect-platform.sh"

    if [ -f "$detect_script" ]; then
        # Funktionen importieren (Source-Guard verhindert main()-Ausfuehrung)
        source "$detect_script"
        DEVICE_MODEL=$(detect_jetson_model)
        DEVICE_RAM=$(detect_ram_total)
        DEVICE_CORES=$(detect_cpu_cores)
        DEVICE_PROFILE=$(get_device_profile)
        DEVICE_CUDA=$(detect_cuda_arch)
        DEVICE_L4T_TAG=$(detect_l4t_pytorch_tag)
    else
        DEVICE_MODEL="Unbekannt"
        DEVICE_RAM=$(grep MemTotal /proc/meminfo 2>/dev/null | awk '{print int($2/1024/1024)}' || echo "0")
        DEVICE_CORES=$(nproc 2>/dev/null || echo "1")
        DEVICE_PROFILE="generic"
        DEVICE_CUDA="8.7"
        DEVICE_L4T_TAG="r36.4.0"
    fi

    # Default-Modell aus Profil extrahieren
    if [ -f "$detect_script" ]; then
        DEFAULT_LLM_MODEL=$(get_config_for_profile "$DEVICE_PROFILE" 2>/dev/null | grep "^LLM_MODEL=" | cut -d= -f2 || true)
        RECOMMENDED_MODELS_STR=$(get_config_for_profile "$DEVICE_PROFILE" 2>/dev/null | grep "^RECOMMENDED_MODELS=" | cut -d= -f2 | tr -d '"' || true)
    fi
    # Rueckfall aus der Kurzliste (config/modelle/kurzliste.json), nicht
    # `gemma4:e4b-q4` -- diese Kennung gibt es dort nicht.
    DEFAULT_LLM_MODEL="${DEFAULT_LLM_MODEL:-gemma4:e4b}"
    RECOMMENDED_MODELS_STR="${RECOMMENDED_MODELS_STR:-gemma4:e4b-q4,mistral:7b}"
}

# =============================================================================
# Hauptprogramm
# =============================================================================

main() {
    print_header

    # Bestehende .env pruefen
    if [ -f "${PROJECT_ROOT}/.env" ]; then
        if [ "$NON_INTERACTIVE" = true ]; then
            print_warn ".env existiert bereits, wird ueberschrieben (--non-interactive)"
        else
            echo -e "  ${YELLOW}Eine .env Datei existiert bereits.${NC}"
            if ! prompt_confirm "Ueberschreiben?"; then
                echo ""
                print_ok "Setup abgebrochen. Bestehende .env beibehalten."
                exit 0
            fi
        fi
        # Backup erst NACH Bestaetigung erstellen (vermeidet Backup-Muell bei Abbruch)
        cp "${PROJECT_ROOT}/.env" "${PROJECT_ROOT}/.env.backup.$(date +%Y%m%d_%H%M%S)"
        rotate_backups 5
        print_ok "Backup der alten .env erstellt (max. 5 rotiert)"
    fi

    # =========================================================================
    # Schritt 1: Hardware-Erkennung
    # =========================================================================

    print_step 1 6 "Hardware-Erkennung"

    detect_hardware

    echo -e "  Erkannt: ${GREEN}${DEVICE_MODEL}${NC}"
    # CUDA und ein Modell sagen nur etwas, wo eine Grafikkarte rechnet. Ohne sie
    # standen hier bis 0.20.0 die Vorgaben des Profils, als waeren sie gemessen (J88).
    local cuda='' mit_modell=nein
    if [ "${ARASUL_LOKALE_KI:-}" != nein ] && gpu_vorhanden; then
        cuda=" | CUDA: ${DEVICE_CUDA}"
        mit_modell=ja
    fi
    echo -e "  RAM:     $((($(ram_mb_gesamt) + 512) / 1024)) GB | CPU: ${DEVICE_CORES} Kerne${cuda}"
    echo -e "  Profil:  ${GREEN}${DEVICE_PROFILE}${NC}"
    if [ "$mit_modell" = ja ]; then
        echo -e "  Modell:  ${DEFAULT_LLM_MODEL} (empfohlen)"
    fi
    echo ""
    print_ok "Hardware erkannt"

    # =========================================================================
    # Schritt 2: Administrator-Konto
    # =========================================================================

    print_step 2 6 "Administrator-Konto"

    if [ "$NON_INTERACTIVE" = true ]; then
        ADMIN_USERNAME="${ADMIN_USERNAME:-admin}"
        ADMIN_EMAIL="${ADMIN_EMAIL:-admin@arasul.local}"
        # Guard against `set -u`: an unset ADMIN_PASSWORD must produce a clear
        # error, not an "unbound variable" crash.
        if [ -z "${ADMIN_PASSWORD:-}" ]; then
            print_err "ADMIN_PASSWORD muss gesetzt sein im Non-Interactive Modus"
            exit 1
        fi
        local pw_error
        if ! pw_error="$(passwort_pruefen "$ADMIN_PASSWORD" 8)"; then
            print_err "ADMIN_PASSWORD ungueltig: ${pw_error}"
            exit 1
        fi
        print_ok "Benutzername: ${ADMIN_USERNAME}"
        print_ok "E-Mail: ${ADMIN_EMAIL}"
        print_ok "Passwort: gesetzt"
    else
        ADMIN_USERNAME=$(prompt_with_default "Benutzername" "admin")
        ADMIN_PASSWORD=$(prompt_password "Passwort (min. 8 Zeichen, A-Z, a-z, 0-9)" 8)
        ADMIN_EMAIL=$(prompt_with_default "E-Mail" "admin@arasul.local")
        echo ""
        echo -e "  ${DIM}Passwort kann spaeter im Dashboard geaendert werden.${NC}"
    fi

    # bcrypt-Hash generieren.
    #
    # Er landet in der `.env` in EINFACHEN Anfuehrungszeichen, und das ist
    # keine Kosmetik: ein bcrypt-Hash sieht aus wie `$2y$10$dvbE0IB…`, und
    # docker compose loest beim Lesen der `.env` `$dvbE0IB` als Variable auf.
    # Am 28.08.2026 am Orin gemessen: "The dvbE0IB… variable is not set.
    # Defaulting to a blank string." bei JEDEM `docker compose`-Aufruf des
    # Bootstraps. Einfache Anfuehrungszeichen schalten diese Aufloesung ab;
    # wer den Wert wieder liest, streicht sie (`env_wert` im Skript `arasul`).
    echo -n -e "  ${DIM}Generiere Passwort-Hash...${NC}"
    ADMIN_HASH=$(generate_bcrypt_hash "$ADMIN_PASSWORD")
    if [ "$ADMIN_HASH" = "GENERATE_ON_FIRST_START" ]; then
        echo -e "\r  ${GREEN}✓${NC} Startpasswort uebernommen, das Konto entsteht beim ersten Start"
    else
        echo -e "\r  ${GREEN}✓${NC} Passwort-Hash generiert       "
    fi

    # =========================================================================
    # Schritt 3: Netzwerk
    # =========================================================================

    print_step 3 6 "Netzwerk"

    if [ "$NON_INTERACTIVE" = true ]; then
        # ARASUL_NETZNAME und NICHT HOSTNAME: `HOSTNAME` ist eine Variable der
        # Bash selbst und traegt den Namen des Rechners. Der Rueckfall auf
        # "arasul" griff deshalb nie -- ein Geraet, das noch "ubuntu" hiess,
        # bekam MDNS_NAME=ubuntu und ein Zertifikat auf "ubuntu.local".
        SETUP_HOSTNAME="${ARASUL_NETZNAME:-arasul}"
    else
        SETUP_HOSTNAME=$(prompt_with_default "Netzname" "arasul")
    fi
    SETUP_HOSTNAME="${SETUP_HOSTNAME%.local}"
    echo -e "  ${DIM}Geraet wird erreichbar unter: https://${SETUP_HOSTNAME}/ und https://${SETUP_HOSTNAME}.local/${NC}"
    print_ok "Netzname: ${SETUP_HOSTNAME}"

    # Unbeaufsichtigter Betrieb (Auto-Reboot bei kritischen Fehlern)
    UNATTENDED_MODE=false
    if [ "$NON_INTERACTIVE" = true ]; then
        UNATTENDED_MODE="${SELF_HEALING_REBOOT_ENABLED:-false}"
    else
        echo ""
        echo -e "  ${DIM}Unbeaufsichtigter Betrieb aktiviert Auto-Reboot bei${NC}"
        echo -e "  ${DIM}kritischen Fehlern (GPU-Hang, Disk-Overflow).${NC}"
        if prompt_confirm "Unbeaufsichtigter Betrieb (Auto-Reboot)?"; then
            UNATTENDED_MODE=true
        fi
    fi
    if [ "$UNATTENDED_MODE" = true ]; then
        print_ok "Auto-Reboot: aktiviert"
    else
        print_ok "Auto-Reboot: deaktiviert"
    fi

    # =========================================================================
    # Schritt 4: Fernzugriff (Tailscale)
    # =========================================================================

    print_step 4 6 "Fernzugriff"

    TAILSCALE_ENABLED=false
    TAILSCALE_AUTH_KEY_VALUE=""

    if [ "$NON_INTERACTIVE" = true ]; then
        if [ "${TAILSCALE_ENABLED_INPUT:-false}" = "true" ] || [ -n "${TAILSCALE_AUTH_KEY:-}" ]; then
            TAILSCALE_ENABLED=true
            TAILSCALE_AUTH_KEY_VALUE="${TAILSCALE_AUTH_KEY:-}"
            print_ok "Tailscale: aktiviert"
        else
            print_ok "Tailscale: deaktiviert"
        fi
    else
        echo -e "  ${DIM}Tailscale ermoeglicht sicheren Remote-Zugriff auf dein${NC}"
        echo -e "  ${DIM}Geraet von ueberall - wie ein privates VPN.${NC}"
        echo -e "  ${DIM}Kostenlos fuer bis zu 100 Geraete.${NC}"
        echo ""
        if prompt_confirm "Tailscale Remote-Zugriff aktivieren?" "n"; then
            TAILSCALE_ENABLED=true
            echo ""
            echo -e "  ${DIM}Erstelle einen Auth-Key auf:${NC}"
            echo -e "  ${BLUE}https://login.tailscale.com/admin/settings/keys${NC}"
            echo -e "  ${DIM}(Reusable + kann spaeter eingegeben werden)${NC}"
            echo ""
            echo -n -e "  ${BLUE}Auth-Key${NC} [Enter = spaeter]: "
            read -r ts_key || ts_key=''
            if [ -n "$ts_key" ]; then
                TAILSCALE_AUTH_KEY_VALUE="$ts_key"
                print_ok "Tailscale: aktiviert (Auth-Key gesetzt)"
            else
                print_ok "Tailscale: aktiviert (Auth-Key spaeter via Dashboard)"
            fi
        else
            print_ok "Tailscale: deaktiviert (kann spaeter aktiviert werden)"
        fi
    fi

    # =========================================================================
    # Schritt 5: KI-Modell
    # =========================================================================

    print_step 5 6 "KI-Modell"

    # Lokale KI, ja oder nein: von `install.sh` oder `./arasul bootstrap`
    # mitgegeben; wer dieses Skript allein ruft, wird hier gefragt.
    LOKALE_KI="$(lokale_ki_entscheiden "${ARASUL_LOKALE_KI:-}")" || exit 1
    # Und wer das Geraet erreicht (J69): im Internet nur ein privates Netz.
    ZUGANG="$(zugang_entscheiden "${ARASUL_ZUGANG:-}")" || exit 1
    # Ein Server ohne Grafikkarte: Grenzen nach seinem Arbeitsspeicher.
    if [ "$LOKALE_KI" = nein ]; then DEVICE_PROFILE="$(profil_ohne_ki "$DEVICE_PROFILE")"; fi

    # Parse empfohlene Modelle
    IFS=',' read -ra MODEL_LIST <<< "$RECOMMENDED_MODELS_STR"

    if [ "$LOKALE_KI" = nein ]; then
        LLM_MODEL=""
        print_ok "Ohne lokale KI: kein Modell auf diesem Geraet"
    elif [ "$NON_INTERACTIVE" = true ]; then
        LLM_MODEL="${LLM_MODEL:-$DEFAULT_LLM_MODEL}"
        print_ok "Modell: ${LLM_MODEL}"
    else
        echo -e "  Empfohlene Modelle fuer ${GREEN}${DEVICE_PROFILE}${NC}:"
        echo ""

        # Model-Optionen zusammenbauen
        local model_options=()
        for model in "${MODEL_LIST[@]}"; do
            model=$(echo "$model" | xargs)  # trim whitespace
            model_options+=("$model")
        done
        model_options+=("Eigenes Modell eingeben")

        local model_idx
        model_idx=$(prompt_select "Auswahl" "${model_options[@]}")

        if [ "$model_idx" -eq "${#MODEL_LIST[@]}" ]; then
            # Eigenes Modell
            echo -n -e "  ${BLUE}Modellname:${NC} "
            read -r LLM_MODEL || LLM_MODEL=''
            if [ -z "$LLM_MODEL" ]; then
                LLM_MODEL="$DEFAULT_LLM_MODEL"
                print_warn "Kein Modell eingegeben, verwende Standard: ${LLM_MODEL}"
            fi
        else
            LLM_MODEL=$(echo "${MODEL_LIST[$model_idx]}" | xargs)
        fi

        echo ""
        print_ok "Modell: ${LLM_MODEL}"
    fi

    # =========================================================================
    # Schritt 5: Zusammenfassung & Bestaetigung
    # =========================================================================

    print_step 6 6 "Zusammenfassung"

    # Secrets generieren
    JWT_SECRET=$(generate_secret 32)
    POSTGRES_PASSWORD=$(generate_password 24)

    echo ""
    echo -e "  ${BOLD}Konfiguration:${NC}"
    echo -e "  Administrator:  ${GREEN}${ADMIN_USERNAME}${NC}"
    echo -e "  E-Mail:         ${ADMIN_EMAIL}"
    echo -e "  Hostname:       ${GREEN}${SETUP_HOSTNAME}.local${NC}"
    echo -e "  KI-Modell:      ${GREEN}${LLM_MODEL:-keins (ohne lokale KI)}${NC}"
    echo -e "  Auto-Reboot:    $([ "$UNATTENDED_MODE" = true ] && echo "${GREEN}aktiviert${NC}" || echo "deaktiviert")"
    echo -e "  Tailscale:      $([ "$TAILSCALE_ENABLED" = true ] && echo "${GREEN}aktiviert${NC}" || echo "deaktiviert")"
    echo -e "  Profil:         ${DEVICE_PROFILE}"
    echo ""
    echo -e "  ${BOLD}Generierte Secrets:${NC}"
    echo -e "    JWT-Secret:       ${GREEN}✓${NC} (${#JWT_SECRET} Zeichen)"
    echo -e "    DB-Passwort:      ${GREEN}✓${NC} (${#POSTGRES_PASSWORD} Zeichen)"

    if [ "$NON_INTERACTIVE" = false ]; then
        echo ""
        if ! prompt_confirm "Konfiguration schreiben?"; then
            echo ""
            print_warn "Setup abgebrochen. Keine Aenderungen vorgenommen."
            exit 1
        fi
    fi

    # =========================================================================
    # .env schreiben (atomic: .env.tmp -> mv)
    # =========================================================================

    schritt ".env schreiben"
    local env_file="${PROJECT_ROOT}/.env"
    local env_file_tmp="${env_file}.tmp"
    # Stale tmp von frueherem Abbruch entfernen
    rm -f "$env_file_tmp"

    cat > "$env_file_tmp" << ENVEOF
# =============================================================================
# Arasul Platform - Konfiguration
# Generiert: $(date -Iseconds)
# Geraet: ${DEVICE_MODEL}
# Profil: ${DEVICE_PROFILE}
# =============================================================================

# --- System ---
SYSTEM_NAME=arasul
# SYSTEM_VERSION bleibt bewusst UNGESETZT, solange die Auslieferung nicht
# versioniert ist. Ungesetzt liest ein Mensch ueberall "Vorserie" statt einer
# fertigen 1.0.0, die es nicht gibt (Plan 023 C6, Befund F-19). Sobald es
# Releases gibt, setzt der Bau hier die Nummer aus dem Tag.
# SYSTEM_VERSION=1.2.0
NODE_ENV=production

# --- Administrator ---
ADMIN_USERNAME=${ADMIN_USERNAME}
ADMIN_PASSWORD=${ADMIN_PASSWORD}
ADMIN_EMAIL=${ADMIN_EMAIL}
ADMIN_HASH='${ADMIN_HASH}'

# --- Sicherheit (automatisch generiert) ---
JWT_SECRET=${JWT_SECRET}

# --- Datenbank ---
POSTGRES_USER=arasul
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
POSTGRES_DB=arasul_db
POSTGRES_HOST=postgres-db
POSTGRES_PORT=5432

# --- Datenbank (erweitert) ---
POSTGRES_MAX_CONNECTIONS=200

# --- Bausteine ---
# Lokale KI: \`ja\` faehrt die Sprachmodelle am Geraet (Profil lokale-ki in
# COMPOSE_PROFILES), \`nein\` laesst sie weg. Aendern mit
# ./install.sh --ohne-lokale-ki oder --mit-lokaler-ki.
ARASUL_LOKALE_KI=${LOKALE_KI}
COMPOSE_PROFILES=$([ "$LOKALE_KI" = ja ] && echo "$KI_PROFIL" || true)

# --- KI-Modell ---
LLM_MODEL=${LLM_MODEL}
LLM_SERVICE_HOST=llm-service
LLM_SERVICE_PORT=11434

# --- Embedding ---
EMBEDDING_SERVICE_HOST=embedding-service
EMBEDDING_SERVICE_PORT=11435
EMBEDDING_MODEL=BAAI/bge-m3
EMBEDDING_VECTOR_SIZE=1024
EMBEDDING_MAX_INPUT_TOKENS=8192


# --- Document Indexer (nur noch Text-Extraktion, seit 26.08.2026) ---
DOCUMENT_INDEXER_HOST=document-indexer
DOCUMENT_INDEXER_API_PORT=9102

# --- Dashboard ---
DASHBOARD_BACKEND_PORT=3001
JWT_EXPIRY=24h
BUILD_HASH=$(git -C "${PROJECT_ROOT}" rev-parse --short HEAD 2>/dev/null || echo "unknown")
LOG_LEVEL=info

# --- Monitoring ---
METRICS_INTERVAL_LIVE=10
METRICS_INTERVAL_PERSIST=300

# --- Self-Healing ---
SELF_HEALING_ENABLED=true
SELF_HEALING_REBOOT_ENABLED=${UNATTENDED_MODE}
SELF_HEALING_INTERVAL=300
SELF_HEALING_LOG_LEVEL=INFO
DISK_WARNING_PERCENT=70
DISK_CLEANUP_PERCENT=80
DISK_CRITICAL_PERCENT=90
DISK_REBOOT_PERCENT=95

# --- Netzwerk ---
MDNS_NAME=${SETUP_HOSTNAME}

# --- Zugang (scripts/lib/zugang.sh, aendern mit ./arasul zugang) ---
# firmennetz: alle IPv4-Adressen. privat: nur die Adresse des privaten Netzes,
# 127.0.0.1 solange es keines gibt. oeffentlich: alle Adressen.
ARASUL_ZUGANG=${ZUGANG}
ARASUL_BIND_ADRESSE=$(zugang_bindung "$ZUGANG" "${ARASUL_PRIVATE_ADRESSE:-}")
ARASUL_PRIVATE_ADRESSE=${ARASUL_PRIVATE_ADRESSE:-}
# 1 auf einem Rechner ohne IPv6
DOCKER_PROXY_DISABLE_IPV6=$(rechner_ohne_ipv6)

# --- Tailscale (Remote-Zugriff) ---
TAILSCALE_ENABLED=${TAILSCALE_ENABLED}
TAILSCALE_AUTH_KEY=${TAILSCALE_AUTH_KEY_VALUE}
TAILSCALE_HOSTNAME=${SETUP_HOSTNAME}
ENVEOF

    # Jetson-Profil: Inline aus bereits geladenen Funktionen generieren
    # (generate_env_config wird NICHT aufgerufen - das Bootstrap-Script
    #  entscheidet selbst, ob apply_jetson_profile noetig ist)
    local detect_script="${SCRIPT_DIR}/setup/detect-platform.sh"
    if [ -f "$detect_script" ]; then
        local profile_config
        profile_config=$(get_config_for_profile "$DEVICE_PROFILE" 2>/dev/null || true)

        # Ohne lokale KI nennt die .env kein Modell, auch nicht das empfohlene.
        if [ "$LOKALE_KI" = nein ]; then
            profile_config=$(grep -vE '^(LLM_MODEL|RECOMMENDED_MODELS)=' <<<"$profile_config" || true)
        fi

        if [ -n "$profile_config" ]; then
            {
                echo ""
                echo "# --- Jetson Hardware-Profil (Profil: ${DEVICE_PROFILE}) ---"
                echo "$profile_config"
                echo ""
                echo "# GPU Configuration"
                echo "TORCH_CUDA_ARCH_LIST=\"${DEVICE_CUDA}\""
                echo "CUDA_VISIBLE_DEVICES=0"
                echo ""
                echo "# Base Image Configuration (for embedding-service Docker build)"
                echo "L4T_PYTORCH_TAG=\"${DEVICE_L4T_TAG}\""
                echo ""
                echo "# System Detection (read-only)"
                echo "JETSON_RAM_TOTAL=${DEVICE_RAM}"
                echo "JETSON_CPU_CORES=${DEVICE_CORES}"
            } >> "$env_file_tmp"
        fi
    fi

    # Die Datei gibt es nur auf einem Jetson. Fehlt sie, legte Docker fuer den
    # Bindmount des Backends auf dem Host einen ORDNER /etc/nv_tegra_release an.
    if [ ! -f /etc/nv_tegra_release ] && ! grep -q "^NV_TEGRA_RELEASE=" "$env_file_tmp"; then
        printf '\n# Kein Jetson: statt /etc/nv_tegra_release (compose.app.yaml)\nNV_TEGRA_RELEASE=/dev/null\n' >> "$env_file_tmp"
    fi

    # Berechtigungen setzen BEVOR atomic move (damit .env nie mit 644 sichtbar ist)
    chmod 600 "$env_file_tmp"

    # Write-Validation: Kernzeilen muessen vorhanden sein
    if ! grep -q "^ADMIN_HASH=" "$env_file_tmp" \
        || ! grep -q "^JWT_SECRET=" "$env_file_tmp" \
        || ! grep -q "^POSTGRES_PASSWORD=" "$env_file_tmp"; then
        print_err "Write-Validation fehlgeschlagen - .env.tmp unvollstaendig"
        rm -f "$env_file_tmp"
        exit 1
    fi

    # Atomic rename: .env.tmp -> .env
    mv "$env_file_tmp" "$env_file"
    SETUP_ENV_WRITTEN=true

    # Docker-Secrets-Dateien erstellen (Vorbereitung fuer docker-compose.secrets.yml)
    schritt "Geheimnisse ablegen"
    local secrets_dir="${PROJECT_ROOT}/config/secrets"
    mkdir -p "$secrets_dir"
    chmod 700 "$secrets_dir"

    echo -n "$ADMIN_PASSWORD" > "$secrets_dir/admin_password"
    echo -n "$POSTGRES_PASSWORD" > "$secrets_dir/postgres_password"
    echo -n "$JWT_SECRET" > "$secrets_dir/jwt_secret"
    # --- Plan 023 S3: Schluessel fuer verschluesselte Sicherungen -------------
    # Ohne ihn laeuft backup.sh mit BACKUP_ENCRYPT=true in den Warnzweig und
    # sichert unverschluesselt weiter. Nur erzeugen, wenn fehlend: ein Wechsel
    # macht jede aeltere Sicherung unlesbar.
    #
    # ACHTUNG beim Betrieb: dieser Schluessel liegt auf demselben Geraet wie die
    # Sicherungen. Gegen Diebstahl der Platte schuetzt das, gegen Verlust des
    # Geraets nicht. Er gehoert zusaetzlich ausser Haus.
    #
    # J37 (02.10.2026): der Schluessel ist zugleich der WIEDERHERSTELLUNGSCODE.
    # Ein neues Geraet bekommt einen kurzen (32 Zeichen Base32), den die
    # Erstausgabe einmal zeigt. Wer ein Geraet NEU aufsetzt und frueher
    # gemachte Sicherungen weiter lesen will, nennt den alten Code
    # (`./install.sh --wiederherstellungscode ...`, ARASUL_WIEDERHERSTELLUNGSCODE):
    # dann wird er geschrieben statt eines neuen. Am 26.09.2026 erzeugte eine
    # Neuinstallation still einen neuen Schluessel, und jede Sicherung auf dem
    # Stick war Papier.
    if [ ! -s "$secrets_dir/backup_encryption_key" ]; then
        # shellcheck source=lib/wiederherstellungscode.sh
        source "${PROJECT_ROOT}/scripts/lib/wiederherstellungscode.sh"
        if [ -n "${ARASUL_WIEDERHERSTELLUNGSCODE:-}" ]; then
            if ist_wiederherstellungscode "$ARASUL_WIEDERHERSTELLUNGSCODE"; then
                printf '%s' "$(schluessel_aus_code "$ARASUL_WIEDERHERSTELLUNGSCODE")" > "$secrets_dir/backup_encryption_key"
                echo "Wiederherstellungscode uebernommen: fruehere Sicherungen bleiben lesbar."
            else
                echo "FEHLER: Das ist kein Wiederherstellungscode (erwartet: 8 Gruppen zu vier Zeichen, ABCD-EFGH-...)." >&2
                exit 1
            fi
        else
            printf '%s' "$(neuer_sicherungsschluessel)" > "$secrets_dir/backup_encryption_key"
        fi
        chmod 600 "$secrets_dir/backup_encryption_key" 2>/dev/null || true
    fi
    # --------------------------------------------------------------------------

    # --- J33: das Administratorpasswort des Firmenordners ---------------------
    # Auch auf einem Geraet ohne das Profil `firmenordner`. Der Grund steht in
    # `setup_secrets()` im `arasul`-Skript, das dieselbe Datei anlegt: ein
    # Dienst, der einmal mit leerem Passwort hochgefahren ist, hat ein
    # Administratorkonto, das sich ohne Verlust der Ablage nicht mehr heilen
    # laesst. Nur wenn sie fehlt -- ein neuer Wert passte nicht mehr zu dem
    # Konto, das schon da ist.
    if [ ! -s "$secrets_dir/firmenordner_admin_password" ]; then
        generate_password 32 | tr -d '\n' > "$secrets_dir/firmenordner_admin_password"
    fi
    # --------------------------------------------------------------------------

    chmod 600 "$secrets_dir"/*

    echo ""
    print_ok ".env geschrieben (Berechtigungen: 600)"
    print_ok "Docker-Secrets-Dateien erstellt in config/secrets/"

    # Install logrotate config. Ohne sudo geht die Einrichtung weiter: die .env
    # steht schon, und fehlen wuerde nur das Kuerzen der Protokolle.
    schritt "Logrotate einrichten"
    if [ -f "${PROJECT_ROOT}/config/logrotate.d/arasul" ]; then
        if sudo cp "${PROJECT_ROOT}/config/logrotate.d/arasul" /etc/logrotate.d/arasul \
            && sudo chmod 644 /etc/logrotate.d/arasul; then
            print_ok "Logrotate-Konfiguration installiert"
        else
            print_warn "Logrotate nicht eingerichtet, Protokolle werden nicht gekuerzt. Nachholen: sudo bash scripts/util/setup-logrotate.sh"
        fi
    fi

    if [ -n "$DEVICE_PROFILE" ] && [ "$DEVICE_PROFILE" != "generic" ]; then
        print_ok "Geraeteprofil: ${DEVICE_PROFILE}"
    fi

    echo ""
    echo -e "${BOLD}══════════════════════════════════════════════════════${NC}"
    echo -e "  ${GREEN}Setup abgeschlossen!${NC}"
    echo ""
    if [ "$ZUGANG" = privat ]; then
        echo -e "  Erreichbar nur ueber ein privates Netz, die Adresse zeigt: ${GREEN}./arasul zugang${NC}"
    else
        echo -e "  Nach der Installation erreichbar unter: ${GREEN}https://${SETUP_HOSTNAME}.local${NC}"
        echo -e "  ${DIM}(unterwegs zusaetzlich via Tailscale-Name, siehe Fernzugriff-Tab)${NC}"
    fi
    # Aus install.sh und dem Bootstrap heraus geht es von selbst weiter.
    if [ "${ARASUL_SETUP_TEIL:-}" != ja ]; then
        echo ""
        echo -e "  Naechster Schritt:"
        echo -e "    ${BOLD}./arasul bootstrap${NC}"
    fi
    echo -e "${BOLD}══════════════════════════════════════════════════════${NC}"
    echo ""
}

main
