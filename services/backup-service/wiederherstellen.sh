#!/bin/bash
# =============================================================================
# wiederherstellen.sh — der Weg zurueck (Phase C9 des Umbaus vom 26.08.2026)
# =============================================================================
# EIN Weg, nicht drei. Bis Phase C9 gab es `scripts/backup/restore.sh`,
# `scripts/recovery/restore-from-backup.sh` und den Zweig im
# Wiederherstellungstest -- drei Fassungen derselben Sache, von denen zwei
# nachweislich nicht liefen: die eine suchte `postgres_*.sql.gz` (die Dateien
# heissen `postgres/arasul_db_*.sql.gz`) und sprach Container
# `arasul-platform-postgres-db-1` an (sie heissen `postgres-db`), die andere
# entschluesselte die Konfiguration, aber nicht den Datenbankabzug -- und bei
# `BACKUP_ENCRYPT=true`, der Vorgabe, ist jeder Abzug verschluesselt.
#
# DIESES SKRIPT LAEUFT IM SICHERUNGS-CONTAINER, weil dort alles liegt, was der
# Weg zurueck braucht: die Archive, der Schluessel als Docker-Secret, `psql`,
# `openssl`. Ein Weg von aussen muesste sich all das noch einmal besorgen.
#
# WAS ES ZURUECKHOLT
#
#   Datenbank   das ganze Datenmodell: Nutzer und Rollen, Apps und Staende,
#               Freigaben, Schluessel je App, Flow-Laeufe mit Schritten,
#               Freigabe-Anfragen, die Modell-Ueberschreibungen des
#               Administrators, das Migrationsbuch.
#   apps        die Pakete unter /arasul/apps -- daraus baut das Backend die
#               Container neu (`POST /api/backup/wiederherstellung`).
#   flows       die Flow-Dateien unter /arasul/flows.
#   firmenordner die Dateien der Firma unter /arasul/firmenordner (J33). Der
#               Dienst muss dafuer STEHEN -- `entpacke_nach` raeumt das Ziel
#               leer, bevor es den Baum zurueckschreibt, und ein laufender
#               OpenCloud sieht dabei mit `inotify` zu, wie ihm der Boden
#               weggezogen wird. Der Weg steht in docs/ops/DISASTER_RECOVERY.md
#               und in docs/features/FIRMENORDNER.md.
#
# WAS ES NICHT ANFASST: die Konfiguration (`.env`, Zertifikate, Geheimnisse).
# Sie WIRD gesichert, aber sie zurueckzuspielen heisst, einem laufenden Geraet
# unter den Fuessen die Zugangsdaten zu tauschen -- danach passt das Passwort
# im Container nicht mehr zu dem in der Datenbank. Auf ein LEERES Geraet gehoert
# sie vor den ersten Start, von Hand; der Weg steht in
# `docs/ops/DISASTER_RECOVERY.md`.
#
# WAS VORHER DA WAR, GEHT NICHT VERLOREN. Vor dem Einspielen entsteht ein
# Abzug des jetzigen Standes unter `/backups/vor_wiederherstellung/`,
# verschluesselt mit dem Schluessel dieses Geraets und 90 Tage lang (kopien.sh,
# J86; lesen mit `kopien.sh lesen <name>`). Wer die
# falsche Sicherung erwischt hat, kommt damit zurueck.
#
# WOHER (M5, 03.10.2026): seit M5 sichert die Nacht STAENDE (staende.sh), und
# ohne weitere Angabe kommt der NEUESTE STAND zurueck. Mit `--stand <id>` ein
# bestimmter (die Kennung aus `staende.sh liste`, die ersten acht Zeichen
# reichen). Aus dem Stand wird ein Ordner bereitgestellt, der aussieht wie
# frueher /backups (`postgres/arasul_db_latest.sql.gz`, `apps/baum/` ...), und
# alles Weitere liest daraus -- derselbe Weg wie vom Datentraeger. Die
# Tagesordner von vor M5 bleiben lesbar: `--datei <name>` nimmt eine Datei
# daraus, und ein Geraet ohne Stand nimmt wie bisher die neueste.
#
# Aufruf (im Container):
#   /usr/local/bin/wiederherstellen.sh                  neuester Stand
#   /usr/local/bin/wiederherstellen.sh --stand <id>     ein bestimmter Stand
#   /usr/local/bin/wiederherstellen.sh --datei <name>   eine bestimmte Datei
#                                                       (Tagesordner vor M5)
#   /usr/local/bin/wiederherstellen.sh --nur-datenbank  ohne die Ordner
#   /usr/local/bin/wiederherstellen.sh --probe          nur pruefen, nichts tun
#   /usr/local/bin/wiederherstellen.sh --app-datenbank <name> [--datei <name>]
#                                                       NUR die Daten EINER
#                                                       App und eines Standes
#                                                       (J35, siehe unten)
#   /usr/local/bin/wiederherstellen.sh --app-paket <app-id>
#                                                       NUR das Paket EINER App
#                                                       (J37): /arasul/apps/<id>
#   /usr/local/bin/wiederherstellen.sh --firmenordner-bereich <kennung>
#                                                       NUR EINEN Bereich des
#                                                       Firmenordners, nur aus
#                                                       einem Stand (siehe unten)
#
# Dazu (J37, 02.10.2026), mit jedem der Aufrufe zu verbinden:
#
#   --quelle extern    die Sicherung stammt VOM DATENTRAEGER
#                      (/arasul/extern/arasul-sicherung/staende-<abdruck>/,
#                      vor M5 der neueste Tagesordner), nicht aus /backups. So kommt ein Kunde an seine Sachen, dessen
#                      Geraet leer ist: der Stick ist alles, was er hat.
#   --quelle ziel      die Sicherung stammt VOM ZIEL AUSSER HAUS (SFTP oder
#                      S3, J76, ausser-haus.sh). Das Ziel muss an diesem
#                      Geraet eingetragen sein; ein leerer Server braucht also
#                      Ziel, Zugang und den Wiederherstellungscode.
#   ARASUL_WIEDERHERSTELLUNGSCODE (Umgebungsvariable, nie in der Befehlszeile)
#                      der Wiederherstellungscode der Installation, mit der die
#                      Sicherung gemacht wurde. Noetig, wenn der Schluessel
#                      dieses Geraets ein anderer ist (Neuinstallation). Er
#                      wird nur fuer diesen Lauf in eine Datei mit 0600
#                      geschrieben und danach geloescht.
#
# Und fuer das Backend, nach dem Zurueckholen des ganzen Geraets:
#
#   --jwt-geheimnis    gibt das `jwt_secret` aus dem Stand aus und fasst nichts
#                      an. Damit sind einige Werte in der Datenbank
#                      verschluesselt (zweiter Faktor, Zugaenge); auf einem
#                      neuen Server schluesselt das Backend sie um. Die
#                      Ausgabe gehoert in kein Protokoll.
#
# Rueckgabe 0, wenn alles zurueckgekommen ist, sonst 1. Der Bericht steht in
# `/backups/wiederherstellung_bericht.json`.
# =============================================================================
set -uo pipefail

BACKUP_DIR="${BACKUP_DIR:-/backups}"
POSTGRES_DIR="${BACKUP_DIR}/postgres"
BERICHT="${BACKUP_DIR}/wiederherstellung_bericht.json"
PROTOKOLL="${BACKUP_DIR}/wiederherstellung.log"
BACKUP_ENCRYPT_KEY_FILE="${BACKUP_ENCRYPT_KEY_FILE:-/run/secrets/backup_encryption_key}"
# Bleibt der des Geraets, auch wenn ein Wiederherstellungscode den anderen ersetzt.
GERAETE_SCHLUESSEL="$BACKUP_ENCRYPT_KEY_FILE"

APPS_ZIEL="${APPS_BACKUP_DIR:-/arasul/apps}"
FLOWS_ZIEL="${FLOWS_BACKUP_DIR:-/arasul/flows}"
FIRMENORDNER_ZIEL="${FIRMENORDNER_BACKUP_DIR:-/arasul/firmenordner}"

DATEI=""
NUR_DATENBANK=false
PROBE=false
APP_DATENBANK=""
APP_PAKET=""
BEREICH=""
QUELLE=lokal
STAND=""
JWT_GEHEIMNIS=false
EXTERN_ORDNER="${BACKUP_EXTERN_ZIEL:-/arasul/extern}"

while [ $# -gt 0 ]; do
    case "$1" in
        --datei) DATEI="$2"; shift 2 ;;
        --nur-datenbank) NUR_DATENBANK=true; shift ;;
        --probe) PROBE=true; shift ;;
        --app-datenbank) APP_DATENBANK="$2"; shift 2 ;;
        --app-paket) APP_PAKET="$2"; shift 2 ;;
        --firmenordner-bereich) BEREICH="$2"; shift 2 ;;
        --quelle) QUELLE="$2"; shift 2 ;;
        --stand) STAND="$2"; shift 2 ;;
        --jwt-geheimnis) JWT_GEHEIMNIS=true; shift ;;
        -h|--help) sed -n '1,102p' "$0"; exit 0 ;;
        *) echo "Unbekanntes Argument: $1" >&2; exit 2 ;;
    esac
done

protokoll() {
    printf '[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" | tee -a "$PROTOKOLL"
}

json_text() {
    local s="$1"
    s="${s//\\/\\\\}"
    s="${s//\"/\\\"}"
    printf '%s' "$s"
}

DB_ZEILEN=0
STAND_GEWAEHLT=""
APPS_STATUS=uebersprungen
FLOWS_STATUS=uebersprungen
FIRMENORDNER_STATUS=uebersprungen
VOR_ABZUG=""

schreibe_bericht() {
    # Wer nur liest, ueberschreibt nicht, was das Zurueckholen berichtet hat.
    [ "$JWT_GEHEIMNIS" = true ] && return 0
    local status="$1" grund="$2" dauer="${3:-0}"
    cat > "$BERICHT" <<EOF
{
  "status": "$(json_text "$status")",
  "grund": "$(json_text "$grund")",
  "sicherung": "$(json_text "$(basename "${DATEI:-}" 2>/dev/null || echo '')")",
  "stand": "$(json_text "${STAND_GEWAEHLT:-}")",
  "tabellen": ${DB_ZEILEN},
  "apps": "$(json_text "$APPS_STATUS")",
  "flows": "$(json_text "$FLOWS_STATUS")",
  "firmenordner": "$(json_text "$FIRMENORDNER_STATUS")",
  "vorher_gesichert": "$(json_text "$(basename "${VOR_ABZUG:-}" 2>/dev/null || echo '')")",
  "dauer_sekunden": ${dauer},
  "zeitpunkt": "$(date -Iseconds)"
}
EOF
    protokoll "Bericht: status=${status} ${grund}"
}

# --- Lesen, egal ob verschluesselt ------------------------------------------
# `encrypt_file` in backup.sh schreibt das Chiffrat unter DEMSELBEN Dateinamen
# zurueck. Eine Sicherung heisst also weiter `.sql.gz`, ist aber keine mehr.
# Ohne diese Erkennung liefe `zcat` darauf auf und der Weg zurueck waere bei
# eingeschalteter Verschluesselung dauerhaft versperrt -- genau der Fehler, den
# `scripts/backup/restore.sh` hatte.
ist_gzip() {
    [ "$(head -c 2 "$1" | od -An -tx1 | tr -d ' \n')" = "1f8b" ]
}

lies_sicherung() {
    local datei="$1"
    if ist_gzip "$datei"; then
        cat "$datei"
        return 0
    fi
    if [ ! -f "$BACKUP_ENCRYPT_KEY_FILE" ]; then
        protokoll "FEHLER: ${datei##*/} ist verschluesselt, der Schluessel fehlt (${BACKUP_ENCRYPT_KEY_FILE})"
        return 1
    fi
    openssl enc -d -aes-256-cbc -pbkdf2 -in "$datei" \
        -pass "file:${BACKUP_ENCRYPT_KEY_FILE}" 2>/dev/null
}

START=$(date +%s)
mkdir -p "$BACKUP_DIR"

# Die Staende (M5): dieselbe Bibliothek wie backup.sh.
# shellcheck source=staende.sh
source "${STAENDE_SKRIPT:-/usr/local/bin/staende.sh}"
# shellcheck source=kopien.sh
source "${KOPIEN_SKRIPT:-$(dirname "${STAENDE_SKRIPT:-/usr/local/bin/staende.sh}")/kopien.sh}"
if [ "$QUELLE" = ziel ]; then
    # shellcheck source=ausser-haus.sh
    source "${AUSSER_HAUS_SKRIPT:-/usr/local/bin/ausser-haus.sh}"
fi

# --- Welcher Schluessel, welche Sicherung? (J37) ------------------------------
# Zwei Fragen, und die zweite haengt an der ersten.
#
# 1. DER SCHLUESSEL. Normalerweise der dieses Geraets. Nach einer
#    Neuinstallation oder einem Werksreset passt er nicht zu dem, was auf dem
#    Datentraeger liegt -- dann nennt der Mensch den WIEDERHERSTELLUNGSCODE der
#    frueheren Installation (Umgebungsvariable, nie die Befehlszeile). Der Code
#    ist der Schluessel selbst in Gruppen zu vier; getippt wird er mit oder
#    ohne Striche, gross oder klein. Welche Schreibweise stimmt, entscheidet
#    nicht der Mensch, sondern der Versuch: er muss den Anfang einer der
#    neuesten Datenbank-Sicherungen oeffnen. Er gilt nur fuer diesen Lauf: eine
#    Datei mit 0600, danach weg.
#    SEIT M5 ist der Versuch einfacher: je Schluessel gibt es ein Repo
#    (`staende-<abdruck>`), also muss nur das Repo zum Abdruck des Codes da
#    sein und sich oeffnen lassen.
# 2. DIE SICHERUNG. `lokal`: aus /backups. `extern`: vom Datentraeger. Seit M5
#    der neueste (oder mit `--stand` der genannte) Stand; ohne Stand wie
#    vorher der neueste Tagesordner, dessen Datenbank sich mit dem Schluessel
#    oeffnen laesst (gibt es keinen, aus dem neuesten, damit der Fehler
#    benennbar ist). Daraus wird ein Ordner zusammengestellt, der aussieht wie
#    /backups (`postgres/arasul_db_latest.sql.gz`, `apps/apps_latest.tar.gz`
#    oder `apps/baum/` ...), und alles Weitere liest daraus. Nur gelesen, nie
#    auf den Datentraeger geschrieben.
#
# ALLES ZWISCHENDURCH LIEGT IN EINEM ORDNER (J87): der bereitgestellte Stand,
# ausgepackte Archive, die Datei mit dem Code. TMPDIR zeigt dorthin. Endet der
# Lauf, ohne aufzuraeumen, nimmt der naechste den ganzen Ordner weg
# (stand_bereit_fegen).
QUELLE_DIR="$BACKUP_DIR"
STAGE=""
TEMP_SCHLUESSEL=""
aufraeumen() {
    [ -n "$STAND_BEREIT" ] && rm -rf "$STAND_BEREIT"
    [ "$QUELLE" = ziel ] && ziel_schliesse
    return 0
}
trap aufraeumen EXIT

case "$QUELLE" in
    lokal|extern|ziel) : ;;
    *) echo "Unbekannte Quelle: $QUELLE (lokal, extern oder ziel)" >&2; exit 2 ;;
esac

if ! stand_bereitstellen "$BACKUP_DIR" zurueck >>"$PROTOKOLL"; then
    protokoll "FEHLER: unter ${BACKUP_DIR} laesst sich nichts bereitstellen (Platte voll?)"
    [ -z "$APP_DATENBANK$APP_PAKET$BEREICH" ] && schreibe_bericht fehler "kein_platz_zum_bereitstellen"
    exit 1
fi
export TMPDIR="$STAND_BEREIT"

ist_datentraeger() {
    local dev_ziel dev_hier
    [ -d "${EXTERN_ORDNER}/arasul-sicherung" ] || return 1
    dev_ziel=$(stat -c %d "$EXTERN_ORDNER" 2>/dev/null || echo "")
    dev_hier=$(stat -c %d "$BACKUP_DIR" 2>/dev/null || echo "")
    [ -n "$dev_ziel" ] && [ "$dev_ziel" != "$dev_hier" ]
}

# Die neuesten Datenbank-Sicherungen der Quelle, neueste zuerst.
dumps_der_quelle() {
    [ "$QUELLE" = ziel ] && return 0   # dort gibt es nur Staende
    if [ "$QUELLE" = extern ]; then
        find "${EXTERN_ORDNER}/arasul-sicherung" -mindepth 2 -maxdepth 2 -name 'arasul_db_*.sql.gz' 2>/dev/null \
            | awk -F/ '{print $(NF-1) "/" $NF "\t" $0}' | sort -r | cut -f2 | head -n 10
    else
        find "${BACKUP_DIR}/postgres" -maxdepth 1 -name 'arasul_db_*.sql.gz' ! -name '*latest*' 2>/dev/null \
            | sort -r | head -n 10
    fi
}

# Oeffnet dieser Schluessel (Datei) den Anfang dieser Sicherung?
oeffnet() { # schluesseldatei, sicherung
    [ -f "$1" ] || return 1
    [ "$(head -c 8 "$2" 2>/dev/null)" = "Salted__" ] || return 0   # Klartext: braucht keinen
    [ "$(openssl enc -d -aes-256-cbc -pbkdf2 -in "$2" -pass "file:$1" 2>/dev/null \
        | head -c 2 | od -An -tx1 | tr -d ' \n')" = "1f8b" ]
}

# Wo die Staende dieser Quelle liegen.
if [ "$QUELLE" = extern ]; then
    STAND_WURZEL="${EXTERN_ORDNER}/arasul-sicherung"
elif [ "$QUELLE" = ziel ]; then
    if ! { ziel_lade && ziel_gueltig && ziel_oeffne; }; then
        protokoll "FEHLER: es ist kein Ziel ausser Haus eingetragen"
        [ -z "$APP_DATENBANK$APP_PAKET$BEREICH" ] && schreibe_bericht fehler "kein_ziel"
        exit 1
    fi
    STAND_WURZEL="$ZIEL_WURZEL"
else
    STAND_WURZEL="$BACKUP_DIR"
fi

if [ -n "$STAND" ] && ! [[ "$STAND" =~ ^([0-9a-f]{8,64}|latest)$ ]]; then
    protokoll "FEHLER: ${STAND} ist keine Kennung eines Stands"
    exit 2
fi

if [ "$QUELLE" = extern ] && ! ist_datentraeger; then
    protokoll "FEHLER: es ist kein Datentraeger mit einer Sicherung angesteckt"
    [ -z "$APP_DATENBANK$APP_PAKET$BEREICH" ] && schreibe_bericht fehler "kein_datentraeger"
    exit 1
fi

if [ -n "${ARASUL_WIEDERHERSTELLUNGSCODE:-}" ]; then
    TEMP_SCHLUESSEL="$(mktemp)"
    chmod 600 "$TEMP_SCHLUESSEL"
    roh="$(printf '%s' "$ARASUL_WIEDERHERSTELLUNGSCODE" | tr -d ' \t\r\n-')"
    unset ARASUL_WIEDERHERSTELLUNGSCODE
    gefunden=false
    for kandidat in "$roh" "$(printf '%s' "$roh" | tr '[:lower:]' '[:upper:]')" \
                    "$(printf '%s' "$roh" | tr '[:upper:]' '[:lower:]')"; do
        printf '%s' "$kandidat" > "$TEMP_SCHLUESSEL"
        if stand_oeffnet "$(stand_repo "$STAND_WURZEL" "$TEMP_SCHLUESSEL")" "$TEMP_SCHLUESSEL"; then
            gefunden=true
            break
        fi
        while IFS= read -r probe_datei; do
            [ -n "$probe_datei" ] || continue
            if oeffnet "$TEMP_SCHLUESSEL" "$probe_datei"; then
                gefunden=true
                break
            fi
        done <<<"$(dumps_der_quelle)"
        [ "$gefunden" = true ] && break
    done
    if [ "$gefunden" != true ]; then
        protokoll "FEHLER: der Wiederherstellungscode oeffnet keine der Sicherungen -- nichts angefasst"
        [ -z "$APP_DATENBANK$APP_PAKET$BEREICH" ] && schreibe_bericht fehler "wiederherstellungscode_passt_nicht"
        exit 1
    fi
    BACKUP_ENCRYPT_KEY_FILE="$TEMP_SCHLUESSEL"
    protokoll "Wiederherstellungscode angenommen (nur fuer diesen Lauf)"
fi

# Die neueste Datei einer Art in einem Tagesordner, die der Schluessel oeffnet
# (sonst die neueste). Mehrere Schluessel an einem Tag gibt es nur nach einer
# Neuinstallation ohne Code; dann liegen beide Staende im selben Ordner.
neueste_lesbare() { # ordner, muster
    local datei erste=""
    for datei in $(ls -1 "$1"/$2 2>/dev/null | sort -r); do
        [ -n "$erste" ] || erste="$datei"
        oeffnet "$BACKUP_ENCRYPT_KEY_FILE" "$datei" && { printf '%s' "$datei"; return 0; }
    done
    printf '%s' "$erste"
}

stelle_datentraeger_bereit() {
    local tag="" kandidat dump datei name db kind
    # Der neueste Tag, dessen Datenbank der Schluessel oeffnet; gibt es keinen,
    # der neueste mit Datenbank.
    for kandidat in $(find "${EXTERN_ORDNER}/arasul-sicherung" -mindepth 1 -maxdepth 1 -type d \
                        -name '[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]' | sort -r); do
        [ -f "${kandidat}/MANIFEST.json" ] || continue
        dump="$(neueste_lesbare "$kandidat" 'arasul_db_*.sql.gz')"
        [ -n "$dump" ] || continue
        [ -n "$tag" ] || tag="$kandidat"          # Rueckfall: der neueste
        if oeffnet "$BACKUP_ENCRYPT_KEY_FILE" "$dump"; then
            tag="$kandidat"
            break
        fi
    done
    if [ -z "$tag" ]; then
        protokoll "FEHLER: auf dem Datentraeger liegt keine Sicherung mit Datenbank"
        return 1
    fi
    STAGE="$(mktemp -d)"
    mkdir -p "${STAGE}/postgres/apps" "${STAGE}/apps" "${STAGE}/flows" "${STAGE}/firmenordner" "${STAGE}/config"
    dump="$(neueste_lesbare "$tag" 'arasul_db_*.sql.gz')"
    ln -sf "$dump" "${STAGE}/postgres/$(basename "$dump")"
    ln -sf "$dump" "${STAGE}/postgres/arasul_db_latest.sql.gz"
    for kind in apps flows firmenordner config; do
        datei="$(neueste_lesbare "$tag" "${kind}_[0-9]*.tar.gz")"
        [ -n "$datei" ] && ln -sf "$datei" "${STAGE}/${kind}/${kind}_latest.tar.gz"
    done
    for db in $(ls -1 "$tag" 2>/dev/null | sed -nE 's/^(arasul_app_.+)_[0-9]{8}_[0-9]{6}\.sql\.gz$/\1/p' | sort -u); do
        datei="$(neueste_lesbare "$tag" "${db}_[0-9]*_[0-9]*.sql.gz")"
        ln -sf "$datei" "${STAGE}/postgres/apps/$(basename "$datei")"
        ln -sf "$datei" "${STAGE}/postgres/apps/${db}_latest.sql.gz"
    done
    QUELLE_DIR="$STAGE"
    protokoll "Quelle: Datentraeger, Sicherung vom $(basename "$tag")"
    return 0
}

# --- Ein Stand (M5) -----------------------------------------------------------
# Geholt wird nur, was dieser Aufruf braucht: fuer eine App-Datenbank nur
# deren Abzug, fuer ein Paket nur dessen Ordner, fuer `--probe` und
# `--nur-datenbank` nur die Datenbank. Der Bereitstellungsordner liegt unter
# /backups (dieselbe Platte, nicht die Schicht des Containers) und geht am
# Ende weg, nach einem Abbruch beim naechsten Lauf.
stelle_stand_bereit() { # repo stand
    local repo="$1" gesucht="${2:-latest}" liste eintrag id zeit kurz pfade=() f db kind quelle
    liste=$(stand_liste "$repo" "$BACKUP_ENCRYPT_KEY_FILE") || {
        protokoll "FEHLER: die Staende lassen sich nicht lesen (${repo##*/})"
        return 1
    }
    if [ "$gesucht" = latest ]; then
        eintrag=$(jq -c '.[-1] // empty' <<<"$liste")
    else
        eintrag=$(jq -c --arg g "$gesucht" '[.[] | select(.id | startswith($g))] | if length == 1 then .[0] else empty end' <<<"$liste")
    fi
    if [ -z "$eintrag" ]; then
        protokoll "FEHLER: kein Stand ${gesucht} (oder nicht eindeutig)"
        return 1
    fi
    id=$(jq -r '.id' <<<"$eintrag")
    zeit=$(jq -r '.zeit' <<<"$eintrag")
    kurz="${id:0:8}"

    if [ -n "$APP_DATENBANK" ]; then
        pfade=("${STAND_DB_QUELLE}/apps/${APP_DATENBANK}.sql")
    elif [ -n "$APP_PAKET" ]; then
        pfade=("${APPS_ZIEL}/${APP_PAKET}")
    elif [ -n "$BEREICH" ]; then
        pfade=("${FIRMENORDNER_ZIEL}/posix/projects/${BEREICH}")
    elif [ "$PROBE" = true ] || [ "$NUR_DATENBANK" = true ]; then
        pfade=("$STAND_DB_QUELLE")
    else
        pfade=("$STAND_DB_QUELLE" "$APPS_ZIEL" "$FLOWS_ZIEL" "$FIRMENORDNER_ZIEL")
    fi

    STAGE="$(mktemp -d)"
    if ! stand_zurueckholen "$repo" "$BACKUP_ENCRYPT_KEY_FILE" "$id" "${STAGE}/roh" "${pfade[@]}" >>"$PROTOKOLL" 2>&1; then
        protokoll "FEHLER: der Stand ${kurz} liess sich nicht zurueckholen"
        return 1
    fi
    mkdir -p "${STAGE}/postgres/apps" "${STAGE}/apps" "${STAGE}/flows" "${STAGE}/firmenordner"
    # Die Abzuege liegen im Stand unkomprimiert; der Weg dahinter liest gzip.
    if [ -f "${STAGE}/roh${STAND_DB_QUELLE}/arasul_db.sql" ]; then
        gzip -1 -c "${STAGE}/roh${STAND_DB_QUELLE}/arasul_db.sql" > "${STAGE}/postgres/arasul_db_stand_${kurz}.sql.gz"
        ln -sf "arasul_db_stand_${kurz}.sql.gz" "${STAGE}/postgres/arasul_db_latest.sql.gz"
    fi
    for f in "${STAGE}/roh${STAND_DB_QUELLE}"/apps/*.sql; do
        [ -f "$f" ] || continue
        db="$(basename "$f" .sql)"
        gzip -1 -c "$f" > "${STAGE}/postgres/apps/${db}_stand_${kurz}.sql.gz"
        ln -sf "${db}_stand_${kurz}.sql.gz" "${STAGE}/postgres/apps/${db}_latest.sql.gz"
    done
    # Die Baeume bleiben Baeume: `apps/baum`, `flows/baum`, `firmenordner/baum`.
    for kind in apps flows firmenordner; do
        case "$kind" in
            apps) quelle="$APPS_ZIEL" ;;
            flows) quelle="$FLOWS_ZIEL" ;;
            firmenordner) quelle="$FIRMENORDNER_ZIEL" ;;
        esac
        [ -d "${STAGE}/roh${quelle}" ] && ln -s "${STAGE}/roh${quelle}" "${STAGE}/${kind}/baum"
    done
    rm -rf "${STAGE:?}/roh${STAND_DB_QUELLE}"
    QUELLE_DIR="$STAGE"
    STAND_GEWAEHLT="$id"
    protokoll "Quelle: Stand ${kurz} vom ${zeit%%.*} ($(case "$QUELLE" in extern) echo Datentraeger ;; ziel) echo Ziel ausser Haus ;; *) echo dieses Geraet ;; esac))"
    return 0
}

# Ein Bereich heisst wie sein Ordner auf der Platte: Kleinbuchstaben, Ziffern,
# Bindestrich (firmenordner_ordner.kennung). Alles andere ist kein Bereich,
# und vor allem kein Pfad.
if [ -n "$BEREICH" ] && ! [[ "$BEREICH" =~ ^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$ ]]; then
    protokoll "FEHLER: ${BEREICH} ist keine Kennung eines Bereichs"
    exit 2
fi

# Stand oder Tagesordner? Mit `--datei` immer der Tagesordner. Sonst der Stand,
# wenn es zum Schluessel eines gibt. Gibt es Staende, aber keine zu diesem
# Schluessel, ist das KEIN Grund, still auf einen alten Tagesordner
# auszuweichen: dann passt der Schluessel nicht, und das wird gesagt.
STAND_REPO_PFAD="$(stand_repo "$STAND_WURZEL" "$BACKUP_ENCRYPT_KEY_FILE" 2>/dev/null || true)"
NIMM_STAND=false
if [ -z "$DATEI" ]; then
    if [ -n "$STAND_REPO_PFAD" ] && stand_oeffnet "$STAND_REPO_PFAD" "$BACKUP_ENCRYPT_KEY_FILE"; then
        NIMM_STAND=true
    elif [ "$QUELLE" = ziel ]; then
        protokoll "FEHLER: am Ziel liegt kein Stand zu diesem Schluessel, oder es antwortet nicht"
        [ -z "$APP_DATENBANK$APP_PAKET$BEREICH" ] && schreibe_bericht fehler "ziel_ohne_stand"
        exit 1
    elif [ -n "$STAND" ] || [ -n "$(stand_repos "$STAND_WURZEL")" ]; then
        protokoll "FEHLER: der Schluessel dieses Geraets oeffnet die Staende nicht. Mit dem Wiederherstellungscode der frueheren Installation geht es."
        [ -z "$APP_DATENBANK$APP_PAKET$BEREICH" ] && schreibe_bericht fehler "schluessel_passt_nicht"
        exit 1
    fi
elif [ "$QUELLE" = ziel ]; then
    protokoll "FEHLER: am Ziel gibt es nur Staende, keine einzelnen Dateien"
    exit 2
elif [ -n "$STAND" ]; then
    protokoll "FEHLER: --stand und --datei schliessen sich aus"
    exit 2
fi

if [ "$JWT_GEHEIMNIS" = true ]; then
    [ "$NIMM_STAND" = true ] || exit 1
    geheimnis=$(stand_restic "$STAND_REPO_PFAD" "$BACKUP_ENCRYPT_KEY_FILE" --no-lock dump "${STAND:-latest}" \
        "${CONFIG_BACKUP_DIR:-/arasul/konfiguration}/config/secrets/jwt_secret" 2>/dev/null) && [ -n "$geheimnis" ] || exit 1
    # Kodiert und mit Vorsatz: `protokoll` schreibt auch auf die Standardausgabe.
    printf 'ERGEBNIS jwt=%s\n' "$(printf '%s' "$geheimnis" | base64 | tr -d '\n')"
    exit 0
fi

if [ "$NIMM_STAND" = true ]; then
    if ! stelle_stand_bereit "$STAND_REPO_PFAD" "${STAND:-latest}"; then
        [ -z "$APP_DATENBANK$APP_PAKET$BEREICH" ] && schreibe_bericht fehler "stand_nicht_zurueckholbar"
        exit 1
    fi
elif [ -n "$BEREICH" ]; then
    # Einen einzelnen Bereich gibt es nur aus einem Stand: ein Tagesordner von
    # vor M5 haelt den Firmenordner als EIN Archiv, und daraus einen Raum
    # herauszuschneiden waere ein zweiter Weg fuer einen Fall, der vergeht.
    protokoll "FEHLER: einen einzelnen Bereich gibt es nur aus einem Stand (seit M5)"
    exit 1
elif [ "$QUELLE" = extern ]; then
    stelle_datentraeger_bereit || exit 1
fi
POSTGRES_DIR="${QUELLE_DIR}/postgres"

# --- Zugang zur Datenbank ----------------------------------------------------
# Mit Vorgaben, obwohl Compose alle drei setzt: unter `set -u` waere eine
# fehlende Variable ein "unbound variable" mitten im Lauf -- ohne Bericht, ohne
# Zeile im Protokoll, und wer danach sucht, findet eine Wiederherstellung, die
# scheinbar nichts getan hat. Ein sprechender Fehlschlag ist besser als ein
# stummer Abbruch.
[ -f "${POSTGRES_PASSWORD_FILE:-}" ] && POSTGRES_PASSWORD=$(cat "$POSTGRES_PASSWORD_FILE")
export PGPASSWORD="${POSTGRES_PASSWORD:-}"
PGH=(-h "${POSTGRES_HOST:-postgres-db}" -U "${POSTGRES_USER:-arasul}")
POSTGRES_DB="${POSTGRES_DB:-arasul_db}"

# --- Rolle und Datenbank einer App (Phase H7) --------------------------------
# Legt an, was fehlt, mit einem Zufallswert als Passwort: ein Shell-Skript kann
# das verschluesselte aus `app_datenbanken` nicht lesen. Das richtige setzt das
# Backend danach (`appDatenbank.sorgeFuer`).
lege_app_an() {
    local db="$1" rolle="$2" wort
    wort=$(head -c 24 /dev/urandom | base64 | tr -d '+/=')
    psql "${PGH[@]}" -d postgres -v ON_ERROR_STOP=1 >>"$PROTOKOLL" 2>&1 <<SQL || true
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${rolle}') THEN
    EXECUTE format('CREATE ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT PASSWORD %L',
                   '${rolle}', '${wort}');
  END IF;
END
\$\$;
SQL
    # `grep -q <<<"$(…)"` und nicht `… | grep -q`: grep steigt beim ersten
    # Treffer aus, der Erzeuger schreibt weiter, und unter `pipefail` ist
    # das Rohr danach zerrissen (`scripts/test/rohrbruch.py`).
    if ! grep -q 1 <<<"$(psql "${PGH[@]}" -d postgres -tAc \
         "SELECT 1 FROM pg_database WHERE datname = '${db}'" 2>/dev/null)"; then
        psql "${PGH[@]}" -d postgres -v ON_ERROR_STOP=1 \
             -c "CREATE DATABASE \"${db}\" OWNER \"${rolle}\"" >>"$PROTOKOLL" 2>&1 || true
        psql "${PGH[@]}" -d postgres -v ON_ERROR_STOP=1 \
             -c "REVOKE ALL ON DATABASE \"${db}\" FROM PUBLIC" >>"$PROTOKOLL" 2>&1 || true
        psql "${PGH[@]}" -d postgres -v ON_ERROR_STOP=1 \
             -c "GRANT CONNECT, TEMPORARY ON DATABASE \"${db}\" TO \"${rolle}\"" \
             >>"$PROTOKOLL" 2>&1 || true
    fi
}

# Einen Abzug ALS DIE ROLLE DER APP einspielen.
#
# Der Abzug ist mit `--no-owner` gezogen und nennt keinen Eigentuemer. Spielt
# ihn `arasul` ein, gehoert danach jede Tabelle `arasul` -- und die App, deren
# Rolle kein Superuser ist, bekommt auf ihre eigenen Daten
# „permission denied". Bis J35 war das der Zustand nach jedem Weg zurueck:
# die Daten waren da, und die App kam nicht heran.
# `SET ROLE` vor dem Abzug macht die Rolle zum Eigentuemer von allem, was er
# anlegt, und das ist dieselbe Lage wie vor der Sicherung.
spiele_app_ein() {
    local db="$1" rolle="$2" abzug="$3"
    { printf 'SET ROLE "%s";\n' "$rolle"; lies_sicherung "$abzug" | zcat; } \
        | psql "${PGH[@]}" -d "$db" -v ON_ERROR_STOP=1 >>"$PROTOKOLL" 2>&1
}

# --- Nur eine App (J35, 25.09.2026) ------------------------------------------
# Der ganze Weg zurueck ersetzt die GANZE Datenbank des Geraets. Wer die Daten
# einer einzigen App zurueckhaben will -- weil sie entfernt wurde, weil ein
# Update sie verdorben hat --, nimmt damit jedem anderen Menschen und jeder
# anderen App alles, was seit der Sicherung geschah. Dieser Zweig fasst genau
# EINE App-Datenbank an und sonst nichts: keine Plattform-Tabelle, keinen
# Ordner, keinen Bericht des ganzen Weges.
#
# Die Datenbank wird VORHER abgezogen (vor_wiederherstellung/) und dann neu
# angelegt statt ueberschrieben: `--clean` im Abzug raeumt nur weg, was er
# selbst kennt, und eine Tabelle, die erst nach der Sicherung dazukam, bliebe
# sonst stehen -- ein Stand, den es nie gab.
# --- Nur das Paket einer App (J37) --------------------------------------------
# Das Gegenstueck zu `--app-datenbank`: das Verzeichnis `/arasul/apps/<id>/`
# (Manifest, fertiges Frontend, Dockerfile mit Kontext) kommt aus dem
# Paket-Archiv zurueck. Der jetzige Stand wird vorher gepackt
# (`vor_wiederherstellung/paket_<id>_...tar.gz`) und erst NACH dem vollstaendigen
# Auspacken ersetzt -- ein Abbruch laesst die App, wie sie war. Das Image baut
# danach das Backend neu (`appStore.spieleEin`), nicht dieses Skript.
if [ -n "$APP_PAKET" ]; then
    if ! [[ "$APP_PAKET" =~ ^[a-z0-9][a-z0-9-]*$ ]] || [ "${#APP_PAKET}" -gt 64 ]; then
        protokoll "FEHLER: ${APP_PAKET} ist keine App-Kennung"
        exit 2
    fi
    archiv="${QUELLE_DIR}/apps/apps_latest.tar.gz"
    baum="${QUELLE_DIR}/apps/baum"
    if [ ! -e "$archiv" ] && [ ! -d "$baum" ]; then
        protokoll "FEHLER: die App ${APP_PAKET} steht nicht in dieser Sicherung"
        exit 1
    fi
    if [ ! -d "$APPS_ZIEL" ]; then
        protokoll "FEHLER: ${APPS_ZIEL} ist nicht eingehaengt"
        exit 1
    fi
fi
if [ -n "$APP_PAKET" ] && [ -d "${QUELLE_DIR}/apps/baum" ]; then
    # Aus einem Stand: der Ordner der App liegt schon ausgepackt da.
    if [ ! -d "${QUELLE_DIR}/apps/baum/${APP_PAKET}" ]; then
        protokoll "FEHLER: die App ${APP_PAKET} steht nicht in dieser Sicherung"
        exit 1
    fi
    if [ "$PROBE" = "true" ]; then
        protokoll "Probe: das Paket von ${APP_PAKET} ist lesbar, nichts angefasst"
        exit 0
    fi
    vorlauf="${QUELLE_DIR}/apps/baum"
elif [ -n "$APP_PAKET" ]; then
    klartext="$(mktemp)"
    if ! lies_sicherung "$(readlink -f "$archiv")" > "$klartext" || ! tar -tzf "$klartext" >/dev/null 2>&1; then
        rm -f "$klartext"
        protokoll "FEHLER: das Archiv der App-Pakete laesst sich nicht lesen (Schluessel passt nicht?)"
        exit 1
    fi
    # `grep -q <<<"$(…)"` und nicht `… | grep -q`: siehe lege_app_an (Rohrbruch).
    if ! grep -q "^\(\./\)\?${APP_PAKET}/" <<<"$(tar -tzf "$klartext" 2>/dev/null)"; then
        rm -f "$klartext"
        protokoll "FEHLER: die App ${APP_PAKET} steht nicht in dieser Sicherung"
        exit 1
    fi
    if [ "$PROBE" = "true" ]; then
        rm -f "$klartext"
        protokoll "Probe: das Paket von ${APP_PAKET} ist lesbar, nichts angefasst"
        exit 0
    fi
    vorlauf="$(mktemp -d)"
    if ! tar -xzf "$klartext" -C "$vorlauf" 2>/dev/null || [ ! -d "${vorlauf}/${APP_PAKET}" ]; then
        rm -rf "$klartext" "$vorlauf"
        protokoll "FEHLER: das Paket von ${APP_PAKET} liess sich nicht auspacken -- nichts angefasst"
        exit 1
    fi
    rm -f "$klartext"
fi
if [ -n "$APP_PAKET" ]; then
    if [ -d "${APPS_ZIEL}/${APP_PAKET}" ]; then
        mkdir -p "${BACKUP_DIR}/vor_wiederherstellung"
        VOR_PAKET="${BACKUP_DIR}/vor_wiederherstellung/paket_${APP_PAKET}_vorher_$(date +%Y%m%d_%H%M%S).tar.gz"
        if tar -cf - -C "$APPS_ZIEL" "$APP_PAKET" 2>/dev/null | gzip | kopie_schreiben "$VOR_PAKET" "$GERAETE_SCHLUESSEL" \
              && kopie_lesen "$VOR_PAKET" "$GERAETE_SCHLUESSEL" | gunzip -t 2>/dev/null; then
            protokoll "Paket von jetzt gesichert: $(basename "$VOR_PAKET")"
        else
            rm -rf "$VOR_PAKET" "$vorlauf"
            protokoll "FEHLER: das jetzige Paket liess sich nicht sichern -- nichts angefasst"
            exit 1
        fi
        rm -rf "${APPS_ZIEL:?}/${APP_PAKET}"
    fi
    if ! cp -a "${vorlauf}/${APP_PAKET}" "${APPS_ZIEL}/"; then
        rm -rf "$vorlauf"
        protokoll "FEHLER: das Paket von ${APP_PAKET} liess sich nicht nach ${APPS_ZIEL} legen"
        exit 1
    fi
    rm -rf "$vorlauf"
    eigner=$(stat -c '%u:%g' "$APPS_ZIEL" 2>/dev/null)
    [ -n "$eigner" ] && chown -R "$eigner" "${APPS_ZIEL}/${APP_PAKET}" 2>/dev/null
    protokoll "${APP_PAKET}: Paket zurueck (${APPS_ZIEL}/${APP_PAKET}) in $(( $(date +%s) - START ))s"
    exit 0
fi

# --- Nur ein Bereich des Firmenordners (Auftrag sicherung-zurueckholen, M5) ---
# Ein Bereich ist ein Raum des Dateidienstes und liegt auf der Platte als
# `posix/projects/<kennung>/`. Zurueck kommen seine DATEIEN, so wie sie im
# Stand standen: was seitdem dazukam, geht, was seitdem fehlt, kommt wieder,
# was sich geaendert hat, bekommt den Inhalt von damals.
#
# DER DIENST LAEUFT DABEI WEITER, und das ist Absicht. Er beobachtet die
# Ablage (`STORAGE_USERS_POSIX_WATCH_FS`) und nimmt von aussen geaenderte
# Dateien nach einer Sekunde auf -- derselbe Weg wie jede Datei, die jemand
# am Geraet ablegt. Damit er dabei nicht durcheinanderkommt, gilt dreierlei:
#
#   1. Seine eigene Verwaltung im Bereich bleibt, wie sie ist: `.oc-nodes`
#      (Knoten, Sperren), `.oc-tmp` (halbe Uploads) und `.Trash` (der
#      Papierkorb gehoert dem Administrator, J33). Sie aus dem Stand
#      zurueckzulegen hiesse, dem laufenden Dienst seine Kennungen zu tauschen.
#   2. Geschrieben wird AN ORT UND STELLE (`--inplace`): eine geaenderte Datei
#      behaelt ihre Knotennummer und mit ihr die Kennung im Dienst, die als
#      erweitertes Attribut daran haengt. Neue Dateien kommen ohne Attribute
#      und werden wie jede neue Datei aufgenommen (`rsync` ohne -X).
#   3. Verglichen wird der INHALT (`--checksum`), nicht Groesse und Zeit: der
#      Abgleichsklient setzt die mtime auf die seines Rechners, und eine
#      geaenderte Datei gleicher Groesse mit alter mtime bliebe sonst stehen.
#
# Den Bereich muss es am Geraet geben -- ein weggeworfener Raum ist im Dienst
# nicht mehr da, und Dateien in einem Ordner, den der Dienst nicht kennt,
# sieht niemand. Erst anlegen, dann zurueckholen.
if [ -n "$BEREICH" ]; then
    vorlage="${QUELLE_DIR}/firmenordner/baum/posix/projects/${BEREICH}"
    ziel="${FIRMENORDNER_ZIEL}/posix/projects/${BEREICH}"
    if [ ! -d "$vorlage" ]; then
        protokoll "FEHLER: der Bereich ${BEREICH} steht nicht in diesem Stand"
        exit 1
    fi
    if [ ! -d "$ziel" ]; then
        protokoll "FEHLER: den Bereich ${BEREICH} gibt es an diesem Geraet nicht (erst anlegen, dann zurueckholen)"
        exit 1
    fi
    if [ "$PROBE" = "true" ]; then
        protokoll "Probe: der Bereich ${BEREICH} ist im Stand lesbar ($(find "$vorlage" -type f ! -path '*/.oc-nodes/*' ! -path '*/.oc-tmp/*' | wc -l | tr -d ' ') Dateien), nichts angefasst"
        exit 0
    fi
    aenderungen="$(mktemp)"
    if ! rsync -a --inplace --checksum --delete --omit-dir-times --itemize-changes \
            --exclude='.oc-nodes' --exclude='.oc-tmp' --exclude='/.Trash' \
            "${vorlage}/" "${ziel}/" >"$aenderungen" 2>>"$PROTOKOLL"; then
        protokoll "FEHLER: der Bereich ${BEREICH} liess sich nicht vollstaendig zurueckschreiben (der Stand davor liegt als eigener Stand vor)"
        rm -f "$aenderungen"
        exit 1
    fi
    geschrieben=$(grep -c '^>f' "$aenderungen" || true)
    entfernt=$(grep -c '^\*deleting .*[^/]$' "$aenderungen" || true)
    ordner_neu=$(grep -c '^cd+' "$aenderungen" || true)
    rm -f "$aenderungen"
    protokoll "${BEREICH}: Bereich zurueck (${geschrieben} Dateien zurueckgeschrieben, ${entfernt} entfernt, ${ordner_neu} Ordner neu) in $(( $(date +%s) - START ))s"
    printf 'ERGEBNIS bereich=%s geschrieben=%s entfernt=%s ordner_neu=%s\n' "$BEREICH" "$geschrieben" "$entfernt" "$ordner_neu"
    exit 0
fi

if [ -n "$APP_DATENBANK" ]; then
    if ! [[ "$APP_DATENBANK" =~ ^arasul_app_[a-z0-9_]+$ ]] || [ "${#APP_DATENBANK}" -gt 63 ]; then
        protokoll "FEHLER: ${APP_DATENBANK} ist kein Name einer App-Datenbank"
        exit 2
    fi
    APP_ORDNER="${POSTGRES_DIR}/apps"
    if [ -z "$DATEI" ]; then
        ABZUG="${APP_ORDNER}/${APP_DATENBANK}_latest.sql.gz"
    else
        case "$DATEI" in
            "${APP_DATENBANK}_"*.sql.gz) ABZUG="${APP_ORDNER}/${DATEI}" ;;
            *) protokoll "FEHLER: ${DATEI} ist keine Sicherung von ${APP_DATENBANK}"
               exit 2 ;;
        esac
    fi
    if [ ! -e "$ABZUG" ]; then
        protokoll "FEHLER: keine Sicherung von ${APP_DATENBANK} (${ABZUG##*/})"
        exit 1
    fi
    ABZUG="$(readlink -f "$ABZUG")"
    if ! lies_sicherung "$ABZUG" | gunzip -t 2>/dev/null; then
        protokoll "FEHLER: ${ABZUG##*/} laesst sich nicht lesen"
        exit 1
    fi
    if [ "$PROBE" = "true" ]; then
        protokoll "Probe: ${ABZUG##*/} ist lesbar, nichts angefasst"
        exit 0
    fi
    if ! psql "${PGH[@]}" -d postgres -tAc 'SELECT 1' >/dev/null 2>&1; then
        protokoll "FEHLER: die Datenbank antwortet nicht"
        exit 1
    fi
    protokoll "Nur ${APP_DATENBANK} aus ${ABZUG##*/}"

    if grep -q 1 <<<"$(psql "${PGH[@]}" -d postgres -tAc \
         "SELECT 1 FROM pg_database WHERE datname = '${APP_DATENBANK}'" 2>/dev/null)"; then
        mkdir -p "${BACKUP_DIR}/vor_wiederherstellung"
        VOR_ABZUG="${BACKUP_DIR}/vor_wiederherstellung/${APP_DATENBANK}_vorher_$(date +%Y%m%d_%H%M%S).sql.gz"
        if pg_dump "${PGH[@]}" -d "$APP_DATENBANK" --no-owner --no-acl --clean --if-exists \
              | gzip | kopie_schreiben "$VOR_ABZUG" "$GERAETE_SCHLUESSEL" \
              && kopie_lesen "$VOR_ABZUG" "$GERAETE_SCHLUESSEL" | gunzip -t 2>/dev/null; then
            protokoll "Stand von jetzt gesichert: $(basename "$VOR_ABZUG")"
        else
            # Hier IST es ein Abbruch, anders als beim ganzen Weg: die Datenbank
            # gibt es, sie hat Daten, und gleich faellt sie. Ohne Kopie davon
            # waere ein falscher Aufruf nicht mehr gutzumachen.
            rm -f "$VOR_ABZUG"
            protokoll "FEHLER: der Stand von jetzt liess sich nicht sichern -- nichts angefasst"
            exit 1
        fi
        psql "${PGH[@]}" -d postgres -v ON_ERROR_STOP=1 \
             -c "DROP DATABASE IF EXISTS \"${APP_DATENBANK}\" WITH (FORCE)" >>"$PROTOKOLL" 2>&1 || {
            protokoll "FEHLER: ${APP_DATENBANK} liess sich nicht neu anlegen"
            exit 1
        }
    fi
    lege_app_an "$APP_DATENBANK" "$APP_DATENBANK"
    if spiele_app_ein "$APP_DATENBANK" "$APP_DATENBANK" "$ABZUG"; then
        TABELLEN=$(psql "${PGH[@]}" -d "$APP_DATENBANK" -tAc \
          "SELECT count(*) FROM information_schema.tables
            WHERE table_type='BASE TABLE'
              AND table_schema NOT IN ('pg_catalog','information_schema')" 2>/dev/null | tr -d ' ')
        protokoll "${APP_DATENBANK}: zurueck (${TABELLEN:-?} Tabellen) in $(( $(date +%s) - START ))s"
        exit 0
    fi
    protokoll "FEHLER: ${APP_DATENBANK} liess sich nicht einspielen. Der vorige Stand liegt in ${VOR_ABZUG:-(keiner)}"
    exit 1
fi

# --- Welche Sicherung? -------------------------------------------------------
if [ -z "$DATEI" ]; then
    DATEI="${POSTGRES_DIR}/arasul_db_latest.sql.gz"
elif [ "${DATEI#/}" = "$DATEI" ]; then
    # Ein blosser Name gilt als Name IM Sicherungsordner. Ein Pfad von aussen
    # hat hier nichts verloren: er koennte auf alles zeigen, was der Container
    # sieht, und das Ergebnis waere eine Datenbank aus unbekannter Quelle.
    DATEI="${POSTGRES_DIR}/${DATEI}"
fi
case "$DATEI" in
    "${POSTGRES_DIR}/"*) : ;;
    *) protokoll "FEHLER: ${DATEI} liegt nicht in ${POSTGRES_DIR}"
       schreibe_bericht fehler "sicherung_ausserhalb_des_ordners"
       exit 1 ;;
esac
if [ ! -f "$DATEI" ]; then
    protokoll "FEHLER: Sicherung nicht gefunden: $DATEI"
    schreibe_bericht fehler "sicherung_nicht_gefunden"
    exit 1
fi
DATEI="$(readlink -f "$DATEI")"
protokoll "Wiederherstellung aus $(basename "$DATEI")"

# --- Ist sie lesbar? ---------------------------------------------------------
# ERST pruefen, DANN etwas anfassen. Eine Sicherung, die sich nicht oeffnen
# laesst, darf keine halb geleerte Datenbank hinterlassen.
if ! lies_sicherung "$DATEI" | gunzip -t 2>/dev/null; then
    if [ "$(head -c 8 "$DATEI" 2>/dev/null)" = "Salted__" ]; then
        protokoll "FEHLER: der Schluessel dieses Geraets passt nicht zur Sicherung. Mit dem Wiederherstellungscode der frueheren Installation geht es."
        schreibe_bericht fehler "schluessel_passt_nicht"
    else
        protokoll "FEHLER: die Sicherung laesst sich nicht lesen (Datei beschaedigt)"
        schreibe_bericht fehler "sicherung_unlesbar"
    fi
    exit 1
fi
protokoll "Sicherung lesbar."

if [ "$PROBE" = "true" ]; then
    schreibe_bericht probe "nichts_angefasst" $(( $(date +%s) - START ))
    exit 0
fi

# --- Erreicht? ----------------------------------------------------------------
if ! psql "${PGH[@]}" -d "$POSTGRES_DB" -tAc 'SELECT 1' >/dev/null 2>&1; then
    protokoll "FEHLER: die Datenbank antwortet nicht"
    schreibe_bericht fehler "datenbank_nicht_erreichbar"
    exit 1
fi

# --- Der Stand von jetzt, bevor er weg ist -----------------------------------
mkdir -p "${BACKUP_DIR}/vor_wiederherstellung"
VOR_ABZUG="${BACKUP_DIR}/vor_wiederherstellung/vorher_$(date +%Y%m%d_%H%M%S).sql.gz"
if pg_dump "${PGH[@]}" -d "$POSTGRES_DB" --no-owner --no-acl --clean --if-exists \
      | gzip | kopie_schreiben "$VOR_ABZUG" "$GERAETE_SCHLUESSEL" \
      && kopie_lesen "$VOR_ABZUG" "$GERAETE_SCHLUESSEL" | gunzip -t 2>/dev/null; then
    protokoll "Stand von jetzt gesichert: $(basename "$VOR_ABZUG")"
else
    # Das ist kein Abbruch: auf einem leeren Geraet gibt es nichts zu sichern,
    # und genau dort wird am haeufigsten wiederhergestellt.
    protokoll "Hinweis: der Stand von jetzt liess sich nicht sichern (leeres Geraet?)"
    rm -f "$VOR_ABZUG"
    VOR_ABZUG=""
fi

# --- Einspielen --------------------------------------------------------------
# Fremde Verbindungen werden vorher getrennt. `DROP TABLE` wartet sonst auf
# jede offene Abfrage, und das Backend haelt einen Verbindungspool. Es baut
# ihn danach von selbst wieder auf; wer waehrend dieser Sekunden auf der
# Oberflaeche klickt, bekommt einen Fehler und beim naechsten Klick nicht mehr.
psql "${PGH[@]}" -d postgres -tAc \
  "SELECT pg_terminate_backend(pid) FROM pg_stat_activity
    WHERE datname = '${POSTGRES_DB}' AND pid <> pg_backend_pid()" >/dev/null 2>&1

# ON_ERROR_STOP=1: ein Abzug, der auf halber Strecke scheitert, muss laut
# scheitern. Ohne das laeuft der Rest weiter und am Ende steht eine Datenbank,
# der die Haelfte fehlt, waehrend der Bericht Erfolg meldet.
if ! lies_sicherung "$DATEI" | zcat | psql "${PGH[@]}" -d "$POSTGRES_DB" \
        -v ON_ERROR_STOP=1 >>"$PROTOKOLL" 2>&1; then
    protokoll "FEHLER: das Einspielen ist abgebrochen. Der vorige Stand liegt in ${VOR_ABZUG:-(keiner)}"
    schreibe_bericht fehler "einspielen_abgebrochen" $(( $(date +%s) - START ))
    exit 1
fi

DB_ZEILEN=$(psql "${PGH[@]}" -d "$POSTGRES_DB" -tAc \
  "SELECT count(*) FROM information_schema.tables
    WHERE table_type='BASE TABLE'
      AND table_schema NOT IN ('pg_catalog','information_schema')" 2>/dev/null | tr -d ' ')
DB_ZEILEN="${DB_ZEILEN:-0}"
protokoll "Datenbank zurueck: ${DB_ZEILEN} Tabellen"

# --- Die Datenbanken der Apps (Phase H7) -------------------------------------
# Seit H7 hat jede App je Stand eine eigene Datenbank im selben Cluster. Die
# NAMEN stehen im Klartext in `app_datenbanken` und sind eben zurueckgekommen;
# das PASSWORT steht daneben verschluesselt, und ein Shell-Skript kann es nicht
# lesen -- der Schluessel steckt in `JWT_SECRET` und die Verschluesselung in
# `utils/tokenCrypto.js`.
#
# Deshalb die Arbeitsteilung: hier entstehen Rolle und Datenbank mit einem
# Zufallswert, damit die Daten hineinpassen. Das RICHTIGE Passwort setzt das
# Backend beim naechsten Start (`appDatenbank.heileAlle`) -- die App im
# Container traegt noch die alte Adresse, und die soll wieder stimmen.
#
# Eine fehlende Sicherung ist hier kein Abbruch: eine App, die seit der letzten
# Nacht dazugekommen ist, hat noch keine. Sie steht dann leer da, und das ist
# richtiger als ein Weg zurueck, der an ihr scheitert.
APP_DB_ZURUECK=0
APP_DB_FEHLER=0
if [ "$DB_ZEILEN" -gt 0 ]; then
    while IFS='|' read -r APP_DB APP_ROLLE; do
        [ -n "$APP_DB" ] || continue
        lege_app_an "$APP_DB" "$APP_ROLLE"
        APP_ABZUG="${POSTGRES_DIR}/apps/${APP_DB}_latest.sql.gz"
        if [ ! -e "$APP_ABZUG" ]; then
            protokoll "${APP_DB}: keine Sicherung vorhanden — leer angelegt"
            continue
        fi
        if spiele_app_ein "$APP_DB" "$APP_ROLLE" "$(readlink -f "$APP_ABZUG")"; then
            APP_DB_ZURUECK=$((APP_DB_ZURUECK + 1))
        else
            protokoll "FEHLER: ${APP_DB} liess sich nicht einspielen"
            APP_DB_FEHLER=$((APP_DB_FEHLER + 1))
        fi
    done < <(psql "${PGH[@]}" -d "$POSTGRES_DB" -tAF'|' -c \
             'SELECT datenbank, rolle FROM public.app_datenbanken ORDER BY datenbank' 2>/dev/null)
fi
if [ "$APP_DB_ZURUECK" -gt 0 ] || [ "$APP_DB_FEHLER" -gt 0 ]; then
    protokoll "App-Datenbanken: ${APP_DB_ZURUECK} zurueck, ${APP_DB_FEHLER} fehlgeschlagen"
fi

# --- Die Dateien -------------------------------------------------------------
# Ein Archiv wird ueber eine ZWISCHENDATEI ausgepackt und nicht ueber eine
# Variable: es ist binaer, und eine Kommandosubstitution verliert NUL-Bytes.
#
# Das Ergebnis kommt ueber $ERGEBNIS zurueck und NICHT ueber die
# Standardausgabe: `protokoll` schreibt selbst dorthin, und eine
# Kommandosubstitution haette jede Protokollzeile mit in den Status gepackt.
ERGEBNIS=""
entpacke_nach() {
    local name="$1" ziel="$2"
    local archiv="${QUELLE_DIR}/${name}/${name}_latest.tar.gz"
    local baum="${QUELLE_DIR}/${name}/baum"
    ERGEBNIS=""

    if [ ! -e "$archiv" ] && [ ! -d "$baum" ]; then
        protokoll "${name}: kein Archiv vorhanden — uebersprungen"
        ERGEBNIS="kein_archiv"
        return 0
    fi
    if [ ! -d "$ziel" ]; then
        protokoll "${name}: ${ziel} ist nicht eingehaengt — uebersprungen"
        ERGEBNIS="nicht_eingehaengt"
        return 0
    fi

    local klartext vorlauf
    if [ -d "$baum" ]; then
        # Aus einem Stand (M5): restic hat den Baum schon vollstaendig
        # zurueckgeholt, bevor hier etwas angefasst wird.
        vorlauf="$(readlink -f "$baum")"
    else
        klartext="$(mktemp)"
        if ! lies_sicherung "$(readlink -f "$archiv")" > "$klartext" \
             || ! tar -tzf "$klartext" >/dev/null 2>&1; then
            rm -f "$klartext"
            protokoll "FEHLER: ${name}: Archiv unlesbar oder beschaedigt"
            ERGEBNIS="unlesbar"
            return 1
        fi

        # ERST vollstaendig auspacken, DANN das Alte wegnehmen. Andersherum
        # hinterliesse ein Auspacken, das auf halber Strecke abbricht, einen
        # leeren Ordner -- und damit ein Geraet ohne Apps, das vorher welche hatte.
        vorlauf="$(mktemp -d)"
        if ! tar -xzf "$klartext" -C "$vorlauf" 2>/dev/null; then
            rm -rf "$klartext" "$vorlauf"
            protokoll "FEHLER: ${name}: Auspacken fehlgeschlagen"
            ERGEBNIS="fehler"
            return 1
        fi
        rm -f "$klartext"
    fi

    # Der Ordner selbst BLEIBT: er ist ein Mountpunkt, ihn zu loeschen ginge
    # nicht und wuerde die Verbindung zum Host kappen. Geleert wird der Inhalt.
    find "$ziel" -mindepth 1 -maxdepth 1 -exec rm -rf {} + 2>/dev/null
    if ! cp -a "$vorlauf/." "$ziel/"; then
        rm -rf "$vorlauf"
        protokoll "FEHLER: ${name}: liess sich nicht nach ${ziel} legen"
        ERGEBNIS="fehler"
        return 1
    fi
    rm -rf "$vorlauf"

    # WEM GEHOEREN DIE DATEIEN JETZT?
    #
    # Dieser Dienst laeuft als root, das Backend als `node` (uid 1000). `tar`
    # legt als root die Eigentuemer aus dem Archiv wieder an, und die stimmen --
    # solange das Archiv sie kennt. Wo es sie nicht kennt (neu angelegte
    # Zwischenordner), bliebe root stehen, und der naechste Deploy derselben App
    # scheiterte beim Loeschen des Versionsordners mit EACCES: ein Fehler, der
    # Wochen spaeter auftritt und nach allem aussieht ausser nach der
    # Wiederherstellung.
    #
    # Deshalb die Regel, die ohnehin gilt: alles unter dem Ordner gehoert dem,
    # dem der Ordner gehoert.
    local eigner
    eigner=$(stat -c '%u:%g' "$ziel" 2>/dev/null)
    [ -n "$eigner" ] && chown -R "$eigner" "$ziel" 2>/dev/null

    local anzahl
    anzahl=$(find "$ziel" -mindepth 1 -maxdepth 1 | wc -l | tr -d ' ')
    protokoll "${name}: zurueck (${anzahl} Eintraege in ${ziel})"
    ERGEBNIS="ok"
    return 0
}

DATEI_FEHLER=0
if [ "$NUR_DATENBANK" = "false" ]; then
    entpacke_nach apps "$APPS_ZIEL" || DATEI_FEHLER=1
    APPS_STATUS="$ERGEBNIS"
    entpacke_nach flows "$FLOWS_ZIEL" || DATEI_FEHLER=1
    FLOWS_STATUS="$ERGEBNIS"
    entpacke_nach firmenordner "$FIRMENORDNER_ZIEL" || DATEI_FEHLER=1
    FIRMENORDNER_STATUS="$ERGEBNIS"
fi

DAUER=$(( $(date +%s) - START ))
if [ "$DATEI_FEHLER" = "1" ]; then
    schreibe_bericht teilweise "datenbank zurueck, Dateien nicht vollstaendig" "$DAUER"
    exit 1
fi
if [ "$APP_DB_FEHLER" -gt 0 ]; then
    schreibe_bericht teilweise \
        "datenbank und dateien zurueck, ${APP_DB_FEHLER} App-Datenbank(en) nicht" "$DAUER"
    exit 1
fi

# „fertig" heisst hier: die Datenbank und die Dateien sind zurueck. Ob die
# App-Container daraus wieder hochkommen, entscheidet das Backend im naechsten
# Schritt -- es baut die Images aus den eben zurueckgeholten Paketen neu. Diese
# Datei sagt darueber bewusst nichts; sie kann es nicht wissen.
schreibe_bericht fertig "datenbank und dateien zurueck" "$DAUER"
protokoll "Fertig in ${DAUER}s. Die App-Container baut das Backend neu."
exit 0
