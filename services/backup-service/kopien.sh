#!/bin/bash
# =============================================================================
# kopien.sh — was ausser den Staenden an Firmendaten liegt (J86, 02.01.2027)
# =============================================================================
# Eine Firma muss fuer jede Sicherung sagen koennen, wann sie geloescht ist.
# Fuer die Staende regelt das staende.sh. Daneben gibt es drei Arten:
#
#   1. ABZUEGE UND PAKETKOPIEN unter vor_wiederherstellung/, die
#      wiederherstellen.sh vor jedem Zurueckholen anlegt. Sie sind
#      verschluesselt wie die uebrigen Sicherungen und entfallen nach
#      STAND_VORHER_TAGE (90), angekuendigt wie die Staende davor (J80), mit
#      eigener Ankuendigung: eine fuer die Staende gilt nicht fuer sie.
#   2. STAENDE EINES ANDEREN SCHLUESSELS (`staende-<abdruck>`), nach einer
#      Neuinstallation ohne den alten Wiederherstellungscode.
#   3. TAGESORDNER von vor M5 und die Ordner noch aelterer Fassungen.
#
# 2 UND 3 FALLEN NIE VON SELBST. Ueber sie gibt es keine Entscheidung, und ein
# Stand eines anderen Schluessels ist vielleicht der einzige Weg an alte Daten.
# Sie stehen mit Alter und Groesse in weitere_kopien.json, und geloescht wird
# nur ueber `loeschen`, das die Verwaltung nach Bestaetigung ruft.
#
# GELOESCHT WIRD NUR, WAS EINEN BEKANNTEN NAMEN TRAEGT. Was jemand selbst in
# einen dieser Ordner gelegt hat, bleibt.
#
# Bibliothek (`source`, nach staende.sh) und Befehl im Container:
#
#   kopien.sh liste                        weitere_kopien.json neu schreiben, zeigen
#   kopien.sh lesen <name>                 eine Kopie aus vor_wiederherstellung/,
#                                          entschluesselt, auf die Standardausgabe
#   kopien.sh loeschen <id> <kennzeichen>  eine alte Sicherung loeschen
# =============================================================================
# shellcheck disable=SC2034

KOPIEN_ORDNER=vor_wiederherstellung
KOPIEN_MUSTER='^(vorher|arasul_app_[a-z0-9_]+_vorher|paket_[a-z0-9-]+_vorher)_([0-9]{8})_([0-9]{6})\.(sql|tar)\.gz$'
# Ab wann Kopien nach ihrer Frist fallen duerfen (frist_pruefen in staende.sh).
KOPIEN_FRIST_DATEI=kopien_frist.json
KOPIEN_BERICHT=weitere_kopien.json

# --- Lesen und Schreiben ------------------------------------------------------
# Dasselbe Verfahren wie die Tagesordner von vor M5 (`openssl enc`, Salted__):
# lesbar mit dem Schluessel des Geraets, also mit dem Wiederherstellungscode.
kopie_verschluesselt() { # datei
    [ "$(head -c 8 "$1" 2>/dev/null | od -An -tx1 | tr -d ' \n')" = 53616c7465645f5f ]
}

# Ohne Schluessel gibt es nichts zu verschluesseln, und ein Zurueckholen darf
# daran nicht scheitern. Dann bleibt die Kopie nur fuer root lesbar.
kopie_schreiben() { # ziel schluesseldatei   (Inhalt auf der Standardeingabe)
    (
        umask 077
        if [ -f "$2" ]; then
            openssl enc -aes-256-cbc -pbkdf2 -salt -out "$1" -pass "file:$2"
        else
            cat >"$1"
        fi
    )
}

kopie_lesen() { # datei schluesseldatei
    if kopie_verschluesselt "$1"; then
        openssl enc -d -aes-256-cbc -pbkdf2 -in "$1" -pass "file:$2" 2>/dev/null
    else
        cat "$1"
    fi
}

# --- Die Kopien von vor einem Zurueckholen ------------------------------------
kopien_zeit() { # JJJJMMTT_hhmmss -> RFC 3339, leer wenn es die Zeit nicht gibt
    date -d "${1:0:4}-${1:4:2}-${1:6:2} ${1:9:2}:${1:11:2}:${1:13:2}" +%Y-%m-%dT%H:%M:%S%z 2>/dev/null || true
}

# Aelteste zuerst. Das Alter steht im Namen: die Zeit der Datei aendert sich,
# wenn jemand den Ordner umzieht. Ein Name ohne gueltige Zeit ist `null` und
# faellt nie.
kopien_liste() { # wurzel -> JSON
    local datei name zeit
    while IFS= read -r datei; do
        name=$(basename "$datei")
        [[ "$name" =~ $KOPIEN_MUSTER ]] || continue
        zeit=$(kopien_zeit "${BASH_REMATCH[2]}_${BASH_REMATCH[3]}")
        printf '%s\t%s\t%s\t%s\n' "$name" "$zeit" "$(stat -c%s "$datei" 2>/dev/null || echo 0)" \
            "$(kopie_verschluesselt "$datei" && echo ja || echo nein)"
    done < <(find "$1/$KOPIEN_ORDNER" -maxdepth 1 -type f 2>/dev/null) | jq -R -s -c "$STAND_JQ_SEKUNDEN"'
        split("\n") | map(select(length > 0) | split("\t")
            | {id: .[0], zeit: (if .[1] == "" then null else .[1] end), bytes: (.[2] | tonumber),
               verschluesselt: (.[3] == "ja"), vorher: true})
        | sort_by((.zeit | sekunden) // 0)'
}

# Was vor J86 im Klartext angelegt wurde, verschluesseln. Ersetzt wird eine Datei
# erst, wenn sich die verschluesselte Fassung Byte fuer Byte zuruecklesen laesst.
# Nichts aus der letzten Stunde: dort schreibt vielleicht gerade ein Zurueckholen.
kopien_schuetzen() { # wurzel schluesseldatei
    local ordner="$1/$KOPIEN_ORDNER" datei neu rc=0
    [ -d "$ordner" ] && [ -f "$2" ] || return 0
    rm -f "${ordner:?}"/.kopie.*
    while IFS= read -r datei; do
        [[ "$(basename "$datei")" =~ $KOPIEN_MUSTER ]] || continue
        kopie_verschluesselt "$datei" && continue
        neu=$(mktemp "$ordner/.kopie.XXXXXX") || return 1
        if kopie_schreiben "$neu" "$2" <"$datei" && kopie_verschluesselt "$neu" \
            && [ "$(kopie_lesen "$neu" "$2" | sha256sum)" = "$(sha256sum <"$datei")" ] \
            && touch -r "$datei" "$neu" && mv -f "$neu" "$datei"; then
            stand_log "Nachtraeglich verschluesselt: $(basename "$datei")"
        else
            rm -f "$neu"
            stand_log "[WARNING] Liess sich nicht verschluesseln: $(basename "$datei")"
            rc=1
        fi
    done < <(find "$ordner" -maxdepth 1 -type f -size +0 -mmin +60 2>/dev/null)
    return "$rc"
}

# Nur der Dienst (root) liest, was noch im Klartext liegt; Verschluesseltes
# gehoert wie jede Sicherung dem, dem der Ordner gehoert (backup.sh).
kopien_sperren() { # wurzel
    local datei
    while IFS= read -r datei; do
        chmod 600 "$datei" 2>/dev/null || true
        kopie_verschluesselt "$datei" && continue
        if [ "$(id -u)" = 0 ]; then chown 0:0 "$datei" 2>/dev/null || true; fi
    done < <(find "$1/$KOPIEN_ORDNER" -maxdepth 1 -type f 2>/dev/null)
    return 0
}

# Setzt KOPIEN_ENTFALLEN (Zahl).
KOPIEN_ENTFALLEN=0
kopien_ablaufen() { # wurzel
    local liste name
    KOPIEN_ENTFALLEN=0
    liste=$(kopien_liste "$1") || return 1
    frist_pruefen "$liste" "$1/$KOPIEN_FRIST_DATEI" "Kopien von vor einem Zurueckholen" || return 1
    for name in ${FRIST_FAELLIG[@]+"${FRIST_FAELLIG[@]}"}; do
        [[ "$name" =~ $KOPIEN_MUSTER ]] || continue
        rm -f "${1:?}/$KOPIEN_ORDNER/${name:?}" || return 1
        KOPIEN_ENTFALLEN=$((KOPIEN_ENTFALLEN + 1))
    done
    return 0
}

# --- Alte Sicherungen: anderer Schluessel, Tagesordner --------------------------
# Was je eine Fassung in Tagesordner geschrieben hat; minio, qdrant, skills und
# escrow stammen aus der Zeit vor dem Umbau vom 26.08.2026.
KOPIEN_TAGES_ORDNER=(postgres apps flows firmenordner config wal-archive minio qdrant skills escrow)
KOPIEN_TS='[0-9]{8}_[0-9]{6}'
KOPIEN_TAGES_LOKAL="^(postgres/((weekly|monthly)/)?arasul_db_${KOPIEN_TS}\.sql\.gz"
KOPIEN_TAGES_LOKAL+="|postgres/apps/arasul_app_[a-z0-9_]+_${KOPIEN_TS}\.sql\.gz"
for KOPIEN_PAAR in apps:apps flows:flows firmenordner:firmenordner config:config minio:documents qdrant:qdrant skills:skills; do
    KOPIEN_TAGES_LOKAL+="|${KOPIEN_PAAR%%:*}/((weekly|monthly)/)?${KOPIEN_PAAR#*:}_${KOPIEN_TS}\.tar\.gz"
done
KOPIEN_TAGES_LOKAL+="|wal-archive/wal_${KOPIEN_TS}\.tar\.gz|escrow/n8n_encryption_key_${KOPIEN_TS}(\.sha256)?)$"
KOPIEN_TAGES_EXTERN="^[0-9]{8}/((arasul_db|arasul_app_[a-z0-9_]+)_${KOPIEN_TS}\.sql\.gz|(apps|flows|firmenordner|config)_${KOPIEN_TS}\.tar\.gz)$"

# Der Ordner der Sicherung auf dem Datentraeger; Rueckgabe 1, wenn keiner steckt
# (dieselbe Frage wie in backup.sh: liegt er auf einem anderen Dateisystem?).
kopien_extern() { # wurzel
    local ziel="${BACKUP_EXTERN_ZIEL:-/arasul/extern}" hier dort
    [ "${BACKUP_EXTERN_AN:-auto}" != false ] && [ -d "$ziel/arasul-sicherung" ] || return 1
    dort=$(stat -c %d "$ziel" 2>/dev/null) && hier=$(stat -c %d "$1" 2>/dev/null) || return 1
    [ "$dort" != "$hier" ] || return 1
    printf '%s/arasul-sicherung' "$ziel"
}

# Die Ordner, in denen Tagesdateien liegen koennen, relativ zur Wurzel.
tagesordner_orte() { # wurzel lokal|extern
    local o
    if [ "$2" = extern ]; then
        for o in "$1"/[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]; do
            [ -d "$o" ] && [ ! -L "$o" ] && basename "$o"
        done
    else
        for o in "${KOPIEN_TAGES_ORDNER[@]}"; do
            [ -d "$1/$o" ] && [ ! -L "$1/$o" ] && printf '%s\n' "$o"
        done
    fi
    return 0
}

# Die Dateien darin: `<bytes> TAB <pfad unter der Wurzel>`.
tagesordner_dateien() { # wurzel lokal|extern
    local groesse pfad ort muster="$KOPIEN_TAGES_LOKAL"
    [ "$2" = extern ] && muster="$KOPIEN_TAGES_EXTERN"
    while IFS= read -r ort; do
        while IFS=$'\t' read -r groesse pfad; do
            [[ "$ort/$pfad" =~ $muster ]] && printf '%s\t%s\n' "$groesse" "$ort/$pfad"
        done < <(find "$1/$ort" -maxdepth 2 -type f -printf '%s\t%P\n' 2>/dev/null | sort -k2)
    done < <(tagesordner_orte "$1" "$2")
    return 0
}

# Ein Eintrag als JSON. Das Kennzeichen fasst zusammen, was der Mensch gesehen
# hat: steckt inzwischen ein anderer Datentraeger, passt es nicht mehr.
kopien_eintrag() { # id art ort anzahl bytes aeltester neuester
    jq -cn --arg id "$1" --arg art "$2" --arg ort "$3" --argjson anzahl "$4" --argjson bytes "$5" \
        --arg a "$6" --arg n "$7" --arg k "$(printf '%s|' "$@" | sha256sum | cut -c1-16)" \
        '{id: $id, art: $art, ort: $ort, anzahl: $anzahl, bytes: $bytes,
          aeltester: (if $a == "" then null else $a end), neuester: (if $n == "" then null else $n end), kennzeichen: $k}'
}

alte_sicherungen() { # wurzel lokal|extern schluesseldatei -> eine JSON-Zeile je Eintrag
    local wurzel="$1" ort="$2" eigener repo name zeiten anzahl dateien stempel
    # Ohne den Schluessel dieses Geraets saehe jedes Repo fremd aus.
    if eigener=$(stand_abdruck "$3"); then
        while IFS= read -r repo; do
            name=$(basename "$repo")
            [[ "$name" =~ ^staende-[0-9a-f]{16}$ ]] && [ "$name" != "staende-${eigener}" ] || continue
            zeiten=$(find "$repo/snapshots" -type f -printf '%T@\n' 2>/dev/null | cut -d. -f1 | sort -n)
            anzahl=$(grep -c . <<<"$zeiten" || true)
            [ "$anzahl" -gt 0 ] || zeiten=$(stat -c %Y "$repo")
            kopien_eintrag "${ort}:${name}" schluessel "$ort" "$anzahl" "$(($(stand_groesse_kb "$repo") * 1024))" \
                "$(jq -rn --argjson t "$(head -n1 <<<"$zeiten")" '$t | todateiso8601')" \
                "$(jq -rn --argjson t "$(tail -n1 <<<"$zeiten")" '$t | todateiso8601')"
        done < <(stand_repos "$wurzel")
    fi
    dateien=$(tagesordner_dateien "$wurzel" "$ort")
    [ -n "$dateien" ] || return 0
    stempel=$(grep -oE "_${KOPIEN_TS}" <<<"$dateien" | cut -c2- | sort)
    kopien_eintrag "${ort}:tagesordner" tagesordner "$ort" "$(grep -c . <<<"$dateien")" \
        "$(awk -F'\t' '{s += $1} END {printf "%.0f", s}' <<<"$dateien")" \
        "$(kopien_zeit "$(head -n1 <<<"$stempel")")" "$(kopien_zeit "$(tail -n1 <<<"$stempel")")"
}

alle_alten() { # wurzel schluesseldatei -> JSON-Liste
    local extern
    {
        alte_sicherungen "$1" lokal "$2"
        if extern=$(kopien_extern "$1"); then
            alte_sicherungen "$extern" extern "$2"
        fi
    } | jq -sc .
}

# --- Was die Verwaltung zeigt: weitere_kopien.json ------------------------------
kopien_bericht() { # wurzel schluesseldatei
    local kopien alte frist ziel="$1/$KOPIEN_BERICHT"
    kopien=$(kopien_liste "$1") && alte=$(alle_alten "$1" "$2") || return 1
    frist=$(jq -c '{angekuendigt, loescht_ab}' "$1/$KOPIEN_FRIST_DATEI" 2>/dev/null) || frist=''
    jq -n --arg zeitpunkt "$(date -Iseconds)" --slurpfile kopien <(printf '%s' "$kopien") \
        --argjson alte "$alte" --argjson frist "${frist:-null}" --argjson tage "$STAND_VORHER_TAGE" "$STAND_JQ_SEKUNDEN"'
        $kopien[0] as $k
        | {zeitpunkt: $zeitpunkt,
           vor_wiederherstellung: {
             anzahl: ($k | length), bytes: ($k | map(.bytes) | add // 0), aelteste: ([$k[].zeit | select(. != null)][0]),
             unverschluesselt: ($k | map(select(.verschluesselt | not)) | length), tage: $tage,
             frist: (if $frist == null then null else ($frist.loescht_ab | sekunden) as $ab
               | $frist + {betroffen: ([$k[] | select(((.zeit | sekunden) // $ab) <= $ab - $tage * 86400)] | length)} end)},
           alte: $alte}' >"$ziel.neu" && mv -f "$ziel.neu" "$ziel"
}

# --- Von Hand loeschen ------------------------------------------------------------
# Nur auf Zuruf eines Administrators (das Backend prueft Rolle und Passwort).
# Letzte Zeile: `ERGEBNIS geloescht=<dateien oder staende> bytes=<n>` oder
# `ERGEBNIS grund=<wort>`.
#
# NIE DIE LETZTE SICHERUNG: geloescht wird erst, wenn es auf diesem Geraet einen
# naechtlichen Stand gibt, den der jetzige Schluessel oeffnet.
kopien_nein() { # grund
    echo "ERGEBNIS grund=$1"
    return 1
}

kopien_loeschen() { # wurzel schluesseldatei id kennzeichen
    local wurzel="$1" schluessel="$2" id="$3" ort name basis eintrag repo staende pfad o
    if ! [[ "$id" =~ ^(lokal|extern):(staende-[0-9a-f]{16}|tagesordner)$ ]]; then
        kopien_nein unbekannt
        return 2
    fi
    ort="${BASH_REMATCH[1]}"
    name="${BASH_REMATCH[2]}"
    exec 9>"$wurzel/.sicherung.sperre"
    if ! timeout 60 flock 9; then
        kopien_nein laeuft
        return 1
    fi

    if ! { repo=$(stand_repo "$wurzel" "$schluessel") && staende=$(stand_liste "$repo" "$schluessel") \
        && jq -e 'any(.[]; .vorher | not)' <<<"$staende" >/dev/null; }; then
        kopien_nein kein_eigener_stand
        return 1
    fi
    basis="$wurzel"
    if [ "$ort" = extern ] && ! basis=$(kopien_extern "$wurzel"); then
        kopien_nein kein_datentraeger
        return 1
    fi
    eintrag=$(alte_sicherungen "$basis" "$ort" "$schluessel" | jq -c --arg id "$id" 'select(.id == $id)')
    if [ -z "$4" ] || [ "$(jq -r '.kennzeichen // empty' <<<"$eintrag")" != "$4" ]; then
        kopien_bericht "$wurzel" "$schluessel"
        kopien_nein geaendert
        return 1
    fi

    if [ "$name" = tagesordner ]; then
        while IFS=$'\t' read -r _ pfad; do
            rm -f "${basis:?}/${pfad:?}"
        done < <(tagesordner_dateien "$basis" "$ort")
        # Die Zeiger auf die neueste Datei, das Verzeichnis je Tag, leere Ordner.
        while IFS= read -r o; do
            if [ "$ort" = extern ]; then
                [ "$(ls -A "${basis:?}/${o:?}")" = MANIFEST.json ] && rm -f "${basis:?}/${o:?}/MANIFEST.json"
            else
                find "${basis:?}/${o:?}" -maxdepth 2 -type l -name '*_latest*' -delete
            fi
            find "${basis:?}/${o:?}" -maxdepth 1 -type d -empty -delete 2>/dev/null
        done < <(tagesordner_orte "$basis" "$ort")
    else
        rm -rf "${basis:?}/${name:?}"
    fi
    [ "$ort" = extern ] && sync
    # Der Hinweis auf aeltere Sicherungen, die nur der fruehere Code oeffnet,
    # zaehlte sonst bis zur naechsten Nacht mit, was weg ist.
    if [ "$name" != tagesordner ] && [ -f "$wurzel/schluessel_pruefung.json" ]; then
        jq --arg ort "$ort" --argjson n "$(jq .anzahl <<<"$eintrag")" '
            .[$ort].unlesbar = ([((.[$ort].unlesbar // 0) - $n), 0] | max)
            | .aeltere_unlesbar = ((.lokal.unlesbar // 0) + (.extern.unlesbar // 0))' \
            "$wurzel/schluessel_pruefung.json" >"$wurzel/schluessel_pruefung.json.neu" \
            && mv -f "$wurzel/schluessel_pruefung.json.neu" "$wurzel/schluessel_pruefung.json"
    fi
    kopien_bericht "$wurzel" "$schluessel"
    if [ -n "$(alte_sicherungen "$basis" "$ort" "$schluessel" | jq -c --arg id "$id" 'select(.id == $id)')" ]; then
        kopien_nein unvollstaendig
        return 1
    fi
    stand_log "Von Hand geloescht: ${id} ($(jq -r '"\(.anzahl), \(.bytes) Bytes, \(.aeltester) bis \(.neuester)"' <<<"$eintrag"))" \
        | tee -a "$wurzel/backup.log"
    jq -r '"ERGEBNIS geloescht=\(.anzahl) bytes=\(.bytes)"' <<<"$eintrag"
}

# --- Befehl --------------------------------------------------------------------------
if [ "${BASH_SOURCE[0]}" = "$0" ]; then
    set -uo pipefail
    # shellcheck source=staende.sh
    source "${STAENDE_SKRIPT:-/usr/local/bin/staende.sh}"
    KOPIEN_WURZEL="${BACKUP_DIR:-/backups}"
    case "${1:-}" in
        liste)
            kopien_bericht "$KOPIEN_WURZEL" "$STAND_SCHLUESSEL" && cat "$KOPIEN_WURZEL/$KOPIEN_BERICHT" ;;
        lesen)
            if ! [[ "${2:-}" =~ $KOPIEN_MUSTER ]] || [ ! -f "$KOPIEN_WURZEL/$KOPIEN_ORDNER/$2" ]; then
                echo "Diese Kopie gibt es nicht: ${2:-}" >&2
                exit 1
            fi
            kopie_lesen "$KOPIEN_WURZEL/$KOPIEN_ORDNER/$2" "$STAND_SCHLUESSEL" ;;
        loeschen)
            kopien_loeschen "$KOPIEN_WURZEL" "$STAND_SCHLUESSEL" "${2:-}" "${3:-}" ;;
        *)
            grep '^#   kopien.sh' "${BASH_SOURCE[0]}" | cut -c3-
            exit 2 ;;
    esac
    exit $?
fi
