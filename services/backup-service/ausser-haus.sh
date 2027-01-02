#!/bin/bash
# =============================================================================
# ausser-haus.sh — die Kopie an einem Ziel ueber SFTP oder S3 (J76, 01.01.2027)
# =============================================================================
# An einem gemieteten Server steckt keine SSD. Wer dort eine Kopie will, die
# nicht beim selben Anbieter liegt, traegt ein Ziel ein. OHNE ZIEL TUT DIESES
# SKRIPT NICHTS.
#
# WAS HINGEHT: der neueste Stand dieses Geraets, mit `restic copy` aus dem Repo
# unter /backups in ein eigenes Repo am Ziel. Verschluesselt ist er schon auf
# der Platte (staende.sh); das Ziel sieht nur Chiffrat, auch keine Namen von
# Apps. Derselbe Schluessel, derselbe Ordnername: `arasul-sicherung/staende-<abdruck>`.
#
# DIE SICHERUNG AM GERAET HAENGT NICHT DARAN. backup.sh ist fertig, bevor das
# hier anfaengt, und wartet nicht darauf: ein eigener Prozess, eine eigene
# Sperre, eine eigene Frist. Die Quelle wird ohne Sperre gelesen (`--no-lock`),
# sonst koennte ein langsames Ziel das Aufraeumen am Geraet tagelang aufhalten.
# Raeumt das Geraet waehrenddessen auf, scheitert hoechstens die Uebertragung,
# und die naechste holt sie nach. Geht der Speicher aus, faellt zuerst dieser
# Prozess (oom_score_adj).
#
# AUFBEWAHRUNG AM ZIEL: dieselbe Regel wie am Geraet (7/12/60, dazu die fuenf
# neuesten). Geloescht wird nur im eigenen Repo und nur, was Kennzeichen UND
# Rechnername der Staende von Arasul traegt. Ist das Ziel voll, faellt dort
# KEIN Stand: das meldet die Oberflaeche.
#
# ZUGANG: liegt mit dem Sicherungsschluessel verschluesselt in
# /backups/ausser-haus/ziel.enc und steht entschluesselt nur waehrend eines
# Laufs in einem Ordner im Arbeitsspeicher. Herein kommt er als
# Umgebungsvariable ARASUL_ZIEL (JSON), nie in der Befehlszeile, und in keiner
# Ausgabe steht er wieder.
#
# DER SERVER AM ANDEREN ENDE (SFTP): sein Hostschluessel wird beim Einrichten
# gezeigt, vom Menschen bestaetigt und festgehalten. Meldet sich spaeter ein
# anderer, geht nichts hin, auch kein Passwort.
#
# STAENDE EINES ANDEREN SCHLUESSELS am Ziel (`staende-<abdruck>` einer frueheren
# Installation, J87) raeumt niemand auf: dieses Geraet kann sie nicht oeffnen.
# Es liest nur, dass sie da sind, wie viele, wie alt und wie gross
# (ziel_fremde.json), und die Verwaltung zeigt es. GELOESCHT WIRD DAVON NICHTS.
#
# LIEGT AM ZIEL SCHON ETWAS, das dieses Geraet nicht kennt (ein neuer Server mit
# dem Code des alten), uebertraegt es NICHTS, bis ein Mensch zurueckgeholt oder
# „hier weiter sichern“ gesagt hat: sonst laege der fast leere neue Server als
# neuester Stand ueber denen, die er gerade braucht.
#
#   ausser-haus.sh pruefen            ARASUL_ZIEL pruefen, nichts behalten
#   ausser-haus.sh setzen             pruefen und behalten
#   ausser-haus.sh entfernen          vergessen; am Ziel bleibt alles liegen
#   ausser-haus.sh anstossen          uebertragen, im Hintergrund
#   ausser-haus.sh uebertragen        uebertragen, hier
#   ausser-haus.sh fortsetzen         „hier weiter sichern“
#   ausser-haus.sh staende            die Staende am Ziel (mit
#                                     ARASUL_WIEDERHERSTELLUNGSCODE die einer
#                                     frueheren Installation)
#   ausser-haus.sh schluessel         der Wiederherstellungscode, bis er
#   ausser-haus.sh schluessel-bestaetigt   als weggeschlossen bestaetigt ist
#
# `pruefen`, `setzen`, `staende` und `schluessel` enden mit EINER Zeile
# `ERGEBNIS {json}`. Ein Fehler hat immer eine `art` (ziel_fehlerart), daraus
# macht das Backend den Satz.
# =============================================================================
set -uo pipefail

ZIEL_BACKUPS="${BACKUP_DIR:-/backups}"
ZIEL_ORDNER="$ZIEL_BACKUPS/ausser-haus"
ZIEL_DATEI="$ZIEL_ORDNER/ziel.enc"
# Lesbar fuer das Backend, ohne Zugang: was eingerichtet ist und wie es lief.
ZIEL_BERICHT="$ZIEL_BACKUPS/ziel_bericht.json"
ZIEL_STAENDE="$ZIEL_BACKUPS/ziel_staende.json"
ZIEL_FREMDE="$ZIEL_BACKUPS/ziel_fremde.json"
# Wem der Schluessel gezeigt und von wem er bestaetigt wurde: der Abdruck.
ZIEL_BESTAETIGT="$ZIEL_ORDNER/schluessel_bestaetigt"
# Der Schluessel DIESES Geraets; wiederherstellen.sh tauscht seinen gegen den
# des genannten Codes, der Zugang bleibt mit diesem hier verschlossen.
ZIEL_GERAETESCHLUESSEL="${BACKUP_ENCRYPT_KEY_FILE:-/run/secrets/backup_encryption_key}"
# Wie lange eine Uebertragung laufen darf. Kuerzer als ein Tag, damit die
# naechste Nacht wieder drankommt; was oben ist, bleibt oben.
ZIEL_FRIST_S="${BACKUP_ZIEL_FRIST_S:-72000}"
ZIEL_PAUSE_S="${BACKUP_ZIEL_PAUSE_S:-60}"

if ! declare -F stand_restic >/dev/null; then
    # shellcheck source=staende.sh
    source "${STAENDE_SKRIPT:-/usr/local/bin/staende.sh}"
fi

ziel_log() { printf '[%s] Ausser Haus: %s\n' "$(date +%Y%m%d_%H%M%S)" "$*"; }

ziel_feld() { jq -r --arg f "$1" '.[$f] // "" | tostring' <<<"$ZIEL_JSON"; }

# --- Der Zugang ----------------------------------------------------------------
ziel_lade() { # setzt ZIEL_JSON
    ZIEL_JSON=""
    [ -f "$ZIEL_DATEI" ] || return 1
    ZIEL_JSON=$(openssl enc -d -aes-256-cbc -pbkdf2 -in "$ZIEL_DATEI" -pass "file:$ZIEL_GERAETESCHLUESSEL" 2>/dev/null) || ZIEL_JSON=""
    jq -e 'type == "object"' <<<"$ZIEL_JSON" >/dev/null 2>&1
}

ziel_speichere() {
    mkdir -p "$ZIEL_ORDNER" && chmod 700 "$ZIEL_ORDNER" || return 1
    (umask 077
     printf '%s' "$ZIEL_JSON" | openssl enc -aes-256-cbc -pbkdf2 -salt -out "$ZIEL_DATEI.neu" -pass "file:$ZIEL_GERAETESCHLUESSEL") \
        && mv -f "$ZIEL_DATEI.neu" "$ZIEL_DATEI"
}

# Die letzte Sperre vor ssh und restic: dieselben Regeln wie im Schema des
# Backends. Nichts davon darf ein Leerzeichen, einen Umbruch oder einen
# fuehrenden Strich in eine Konfiguration oder einen Befehl tragen.
ziel_gueltig() {
    jq -e '
      def text($re): type == "string" and test("\\A(?:" + $re + ")\\z");
      def pfad: (. // "") | (text("[A-Za-z0-9._~/-]{0,200}") and (test("(^|/)\\.\\.(/|$)|^-|^~") | not));
      (.pfad | pfad) and
      if .art == "sftp" then
        (.host | text("[A-Za-z0-9:][A-Za-z0-9.:-]{0,252}"))
        and (.port | type == "number" and . >= 1 and . <= 65535 and floor == .)
        and (.benutzer | text("[A-Za-z0-9_][A-Za-z0-9._@+-]{0,63}"))
        and ((.passwort // "") != "" or (.ssh_schluessel // "") != "")
        and ((.passwort // "") | test("[\\r\\n]") | not)
      elif .art == "s3" then
        (.endpunkt | text("https://[A-Za-z0-9][A-Za-z0-9.-]{0,252}(:[0-9]{1,5})?"))
        and (.bucket | text("[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]"))
        and ((.region // "") | text("[A-Za-z0-9-]{0,64}"))
        and (.zugangs_id | text("[!-~]{1,256}"))
        and (.geheimnis | text("[!-~]{1,256}"))
      else false end' <<<"$ZIEL_JSON" >/dev/null 2>&1
}

# --- Die Sitzung: der Zugang, solange ein Lauf ihn braucht ----------------------
ZIEL_SITZUNG=""
ZIEL_WURZEL=""
ziel_schliesse() {
    [ -n "$ZIEL_SITZUNG" ] && rm -rf "$ZIEL_SITZUNG"
    ZIEL_SITZUNG=""
    STAND_FERN_FEHLER=""
    unset AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_DEFAULT_REGION SSH_ASKPASS SSH_ASKPASS_REQUIRE ARASUL_ZIEL_SITZUNG
    return 0
}

ziel_oeffne() { # setzt ZIEL_WURZEL und STAND_FERN_ARGS
    local ort="${ZIEL_SITZUNG_ORT:-/dev/shm}" pfad art
    { [ -d "$ort" ] && [ -w "$ort" ]; } || ort="${TMPDIR:-/tmp}"
    ZIEL_SITZUNG=$(mktemp -d "$ort/ziel.XXXXXX") || return 1
    chmod 700 "$ZIEL_SITZUNG"
    STAND_FERN_FEHLER="$ZIEL_SITZUNG/restic.log"
    pfad=$(ziel_feld pfad)
    while [ "${pfad%/}" != "$pfad" ]; do pfad="${pfad%/}"; done
    if [ "$(ziel_feld art)" = s3 ]; then
        AWS_ACCESS_KEY_ID=$(ziel_feld zugangs_id)
        AWS_SECRET_ACCESS_KEY=$(ziel_feld geheimnis)
        AWS_DEFAULT_REGION=$(ziel_feld region)
        export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY
        if [ -n "$AWS_DEFAULT_REGION" ]; then export AWS_DEFAULT_REGION; else unset AWS_DEFAULT_REGION; fi
        ZIEL_WURZEL="s3:$(ziel_feld endpunkt)/$(ziel_feld bucket)${pfad:+/${pfad#/}}/arasul-sicherung"
        STAND_FERN_ARGS=(-o s3.connections=3)
        return 0
    fi
    art=$(ziel_feld hostschluessel)
    art="${art%% *}"
    [ "$art" = ssh-rsa ] && art=rsa-sha2-512,rsa-sha2-256
    printf 'arasul-ziel %s\n' "$(ziel_feld hostschluessel)" >"$ZIEL_SITZUNG/known_hosts"
    {
        echo "Host arasul-ziel"
        echo "  HostName $(ziel_feld host)"
        echo "  HostKeyAlias arasul-ziel"
        echo "  Port $(ziel_feld port)"
        echo "  User $(ziel_feld benutzer)"
        echo "  UserKnownHostsFile $ZIEL_SITZUNG/known_hosts"
        echo "  GlobalKnownHostsFile /dev/null"
        echo "  StrictHostKeyChecking yes"
        echo "  HostKeyAlgorithms $art"
        echo "  UpdateHostKeys no"
        echo "  ConnectTimeout 20"
        echo "  ServerAliveInterval 30"
        echo "  ServerAliveCountMax 4"
        echo "  ForwardAgent no"
        echo "  ClearAllForwardings yes"
        echo "  IdentityAgent none"
        echo "  NumberOfPasswordPrompts 1"
        if [ -n "$(ziel_feld ssh_schluessel)" ]; then
            echo "  IdentityFile $ZIEL_SITZUNG/schluessel"
            echo "  IdentitiesOnly yes"
            echo "  PreferredAuthentications publickey"
            echo "  BatchMode yes"
        else
            echo "  PubkeyAuthentication no"
            echo "  PreferredAuthentications password,keyboard-interactive"
        fi
    } >"$ZIEL_SITZUNG/ssh.conf"
    (umask 077
     printf '%s\n' "$(ziel_feld ssh_schluessel | tr -d '\r')" >"$ZIEL_SITZUNG/schluessel"
     printf '%s\n' "$(ziel_feld passwort)" >"$ZIEL_SITZUNG/passwort")
    # Nach dem Passwort fragt ssh ein Programm, und das ist dieses Skript
    # (ganz unten): /dev/shm ist im Container `noexec`.
    export SSH_ASKPASS="$ZIEL_SELBST" SSH_ASKPASS_REQUIRE=force ARASUL_ZIEL_SITZUNG="$ZIEL_SITZUNG"
    ZIEL_WURZEL="sftp:arasul-ziel:${pfad:+$pfad/}arasul-sicherung"
    STAND_FERN_ARGS=(-o "sftp.command=ssh -E $ZIEL_SITZUNG/ssh.log -F $ZIEL_SITZUNG/ssh.conf arasul-ziel -s sftp" -o sftp.connections=3)
}

# restic gegen das Ziel: setzt ZIEL_SAGT, was ssh und restic an Fehlern melden.
# ssh schreibt in eine eigene Datei: endet es schnell, schliesst restic die
# Leitung, bevor es sie gelesen hat ("file already closed"), und der Grund fehlt.
ziel_restic() { # [stand_restic-Argumente...]
    local rc=0 protokoll="$ZIEL_SITZUNG/ssh.log"
    : >"$protokoll"
    ZIEL_SAGT=$(stand_restic "$@" 2>&1 >/dev/null) || rc=$?
    [ -s "$protokoll" ] && ZIEL_SAGT="$(cat "$protokoll")"$'\n'"$ZIEL_SAGT"
    return "$rc"
}

# Nach einem Aufruf, der seine Meldung wegwirft (stand_liste): der Grund als Art.
ziel_grund() { # setzt ZIEL_ART
    ZIEL_SAGT="$(cat "$ZIEL_SITZUNG/ssh.log" "$STAND_FERN_FEHLER" 2>/dev/null)"
    ZIEL_ART=$(ziel_fehlerart "$ZIEL_SAGT")
    ziel_log "[WARNING] $(tail -n 4 <<<"$ZIEL_SAGT" | tr '\n' ' ')"
}

# Was schiefging, als ein Wort. Der Text von ssh und restic bleibt im Protokoll
# des Containers.
ziel_fehlerart() { # text rueckgabe
    if grep -qiE 'host key verification failed|host identification has changed|host key is known|no matching host key type' <<<"$1"; then echo hostschluessel
    elif grep -qi 'already locked' <<<"$1"; then echo gesperrt
    elif grep -qiE 'permission denied \(|too many authentication|load key|InvalidAccessKeyId|SignatureDoesNotMatch|Access Key Id you provided|signature we calculated|Access ?Denied|invalid access key|\b403\b' <<<"$1"; then echo anmeldung
    elif grep -qiE 'no space left|quota|XMinioStorageFull|insufficient.?storage' <<<"$1"; then echo voll
    elif grep -qiE 'bucket does not exist|NoSuchBucket|permission denied|read-only file system' <<<"$1"; then echo ordner
    elif grep -qiE 'connection refused|timed out|timeout|no route to host|could not resolve|no such host|network is unreachable|connection reset|connection closed|x509|certificate|unexpected EOF' <<<"$1"; then echo nicht_erreichbar
    elif grep -qiE 'config file already exists|wrong password or no key' <<<"$1"; then echo repo_unlesbar
    elif grep -qF 'SSH_FX_FAILURE' <<<"$1"; then echo abgelehnt
    elif grep -qiE 'is there a repository at the following location' <<<"$1"; then echo kein_repo
    elif [ "${2:-1}" = 124 ]; then echo nicht_erreichbar
    else echo fehler; fi
}

# Nur der Name des Ziels, nie der Zugang.
ziel_anzeige() {
    jq -c '{art, pfad: (.pfad // "")}
      + if .art == "s3" then {endpunkt, bucket, region: (.region // "")}
        else {host, port, benutzer, fingerabdruck, anmeldung: (if (.ssh_schluessel // "") != "" then "schluessel" else "passwort" end)} end' <<<"$ZIEL_JSON"
}

ziel_schreibe() { # datei json
    printf '%s\n' "$2" >"$1.neu" && chmod 644 "$1.neu" && mv -f "$1.neu" "$1"
}

# Felder in den Bericht mischen: ziel_melde <jq-Ausdruck> [jq-Argumente...]
ziel_melde() {
    local ausdruck="$1" alt neu
    shift
    alt=$(jq -c 'objects' "$ZIEL_BERICHT" 2>/dev/null)
    [ -n "$alt" ] || alt='{}'
    neu=$(jq -c --arg jetzt "$(date -Iseconds)" "$@" "$ausdruck" <<<"$alt") && ziel_schreibe "$ZIEL_BERICHT" "$neu"
}

ziel_ergebnis() { printf 'ERGEBNIS %s\n' "$1"; }
ziel_gescheitert() { # art [zusatz-json]
    local zusatz="${2:-}"
    [ -n "$zusatz" ] || zusatz='{}'
    ziel_ergebnis "$(jq -cn --arg a "$1" --argjson z "$zusatz" '{ok: false, art: $a} + $z')"
    return 1
}

# --- Erreichbar, und steht das Repo? ---------------------------------------------
ZIEL_REPO=""
ZIEL_SAGT=""
ZIEL_ART=""
ziel_bereit() { # [schluesseldatei] [nicht-anlegen]
    local schluessel="${1:-$ZIEL_GERAETESCHLUESSEL}" rc=0
    ZIEL_REPO=$(stand_repo "$ZIEL_WURZEL" "$schluessel") || { ZIEL_ART=schluessel_fehlt; return 1; }
    STAND_FRIST_S=120
    ziel_restic "$ZIEL_REPO" "$schluessel" cat config || rc=$?
    if [ "$rc" != 0 ] && [ "${2:-}" != nicht-anlegen ]; then
        # Kein Repo oder kein Weg dorthin: Anlegen sagt, was von beidem. Ein
        # vorhandenes Repo fasst `init` nicht an.
        rc=0
        ziel_restic "$ZIEL_REPO" "$schluessel" init --repository-version 2 || rc=$?
        # SFTP sagt zu vielem nur „Failure“. Beim Anlegen ist es der Ordner.
        [ "$rc" != 0 ] && [ "$(ziel_fehlerart "$ZIEL_SAGT")" = abgelehnt ] && ZIEL_SAGT='permission denied'
        # Es steht schon eines da: dann war das erste Lesen gestoert, oder es
        # gehoert zu einem anderen Schluessel. Das sagt erst ein zweites Lesen.
        if [ "$rc" != 0 ] && grep -qi 'already exists\|already initialized' <<<"$ZIEL_SAGT"; then
            rc=0
            ziel_restic "$ZIEL_REPO" "$schluessel" cat config || rc=$?
        fi
    fi
    STAND_FRIST_S=""
    [ "$rc" = 0 ] && return 0
    ZIEL_ART=$(ziel_fehlerart "$ZIEL_SAGT" "$rc")
    ziel_log "[WARNING] $(tail -n 4 <<<"$ZIEL_SAGT" | tr '\n' ' ')"
    return 1
}

# Der Hostschluessel, wie er sich gerade meldet: setzt ihn in ZIEL_JSON.
ziel_hostschluessel() {
    local zeile="" art
    # Eine Art nach der anderen, meist also EINE Verbindung: neuere Server
    # (OpenSSH ab 9.8) sperren, wer sich oft verbindet und nicht anmeldet.
    for art in ed25519 ecdsa rsa; do
        zeile=$(ssh-keyscan -T 15 -t "$art" -p "$(ziel_feld port)" "$(ziel_feld host)" 2>/dev/null \
            | awk '!/^#/ && NF >= 3 {print $2 " " $3; exit}')
        [ -n "$zeile" ] && break
    done
    [ -n "$zeile" ] || return 1
    ZIEL_JSON=$(jq -c --arg h "$zeile" --arg f "$(printf 'x %s\n' "$zeile" | ssh-keygen -lf - | awk '{print $2}')" \
        '. + {hostschluessel: $h, fingerabdruck: $f}' <<<"$ZIEL_JSON")
}

# Gemeinsam fuer pruefen und setzen. Setzt ZIEL_ANZAHL und ZIEL_NEUESTER.
ziel_probe() {
    local bestaetigt liste
    ZIEL_JSON="${ARASUL_ZIEL:-}"
    unset ARASUL_ZIEL
    [ -f "$ZIEL_GERAETESCHLUESSEL" ] || { ziel_gescheitert schluessel_fehlt; return 1; }
    ziel_gueltig || { ziel_gescheitert angaben; return 1; }
    if [ "$(ziel_feld art)" = sftp ]; then
        bestaetigt=$(ziel_feld fingerabdruck)
        ziel_hostschluessel || { ziel_gescheitert nicht_erreichbar; return 1; }
        # Erst der Mensch, dann die Anmeldung: an einen Server, den niemand
        # bestaetigt hat, geht kein Passwort.
        if [ -z "$bestaetigt" ]; then
            ziel_gescheitert hostschluessel_bestaetigen "$(jq -c '{fingerabdruck}' <<<"$ZIEL_JSON")"
            return 1
        fi
        if [ "$bestaetigt" != "$(ziel_feld fingerabdruck)" ]; then
            ziel_gescheitert hostschluessel "$(jq -c '{fingerabdruck}' <<<"$ZIEL_JSON")"
            return 1
        fi
    fi
    ziel_oeffne || { ziel_gescheitert fehler; return 1; }
    ziel_bereit || { ziel_gescheitert "$ZIEL_ART"; return 1; }
    # Auflisten legt am Ziel eine Sperre an und nimmt sie weg: Schreiben geht.
    STAND_FRIST_S=300
    liste=$(stand_liste "$ZIEL_REPO" "$ZIEL_GERAETESCHLUESSEL") || { STAND_FRIST_S=""; ziel_grund; ziel_gescheitert "$ZIEL_ART"; return 1; }
    STAND_FRIST_S=""
    ZIEL_ANZAHL=$(jq 'length' <<<"$liste")
    ZIEL_NEUESTER=$(jq -r '.[-1].zeit // ""' <<<"$liste")
    ZIEL_LISTE="$liste"
}

ziel_pruefen() {
    ziel_probe || return 1
    ziel_ergebnis "$(jq -cn --argjson n "$ZIEL_ANZAHL" --arg z "$ZIEL_NEUESTER" '{ok: true, staende: $n, neuester: (if $z == "" then null else $z end)}')"
}

# Die Sperre fuer alles, was das Ziel aendert. Laeuft gerade eine Uebertragung,
# endet sie: sonst lueden Stunden weiter an ein Ziel, das niemand mehr will, und
# ihr Ergebnis stuende danach im Bericht des neuen.
ziel_prozesse() { # pid: er und alle darunter
    local kind
    echo "$1"
    for kind in $(pgrep -P "$1"); do ziel_prozesse "$kind"; done
}
# ERST RESTIC, MIT INT, UND SEIN SSH NICHT (J87). restic haelt am Ziel eine Sperre
# und nimmt sie bei INT noch weg, aber nur ueber eine Verbindung, die steht. Wer
# beide zugleich beendete, liess die Sperre liegen, und danach scheiterte jedes
# Lesen dort. Steht das Ziel still, geht es nach der Frist ohne Ruecksicht.
ziel_beende() { # pid
    local alle p
    alle=$(ziel_prozesse "$1")
    kill -TERM "$1" 2>/dev/null    # wirkt, sobald sein Kind endet
    for p in $alle; do
        if grep -qx "$p" <<<"$(pgrep -x restic)"; then kill -INT "$p" 2>/dev/null
        elif grep -qx "$p" <<<"$(pgrep -x sleep)"; then kill -TERM "$p" 2>/dev/null; fi
    done
    for _ in $(seq 50); do
        kill -0 "$1" 2>/dev/null || return 0
        sleep 0.2
    done
    # Der Lauf selbst zuletzt: enden seine Kinder, nimmt er den entschluesselten
    # Zugang noch weg.
    for p in $alle $(ziel_prozesse "$1"); do [ "$p" = "$1" ] || kill -KILL "$p" 2>/dev/null; done
    for _ in $(seq 25); do
        kill -0 "$1" 2>/dev/null || return 0
        sleep 0.2
    done
    kill -KILL "$1" 2>/dev/null
}
ziel_nimm_sperre() {
    local lauf
    mkdir -p "$ZIEL_ORDNER" && chmod 700 "$ZIEL_ORDNER" || return 1
    exec 8>"$ZIEL_ORDNER/.sperre"
    flock -n 8 && return 0
    lauf=$(cat "$ZIEL_ORDNER/.lauf" 2>/dev/null)
    if [[ "$lauf" =~ ^[0-9]+$ ]]; then ziel_beende "$lauf"; fi
    # Nicht `flock -w`: das kennt busybox nicht.
    for _ in $(seq 150); do
        flock -n 8 && return 0
        sleep 0.2
    done
    return 1
}

ziel_setzen() {
    local lokal bekannt=true wartet=false
    ziel_probe || return 1
    if [ "$ZIEL_ANZAHL" -gt 0 ]; then
        lokal=$(stand_liste "$(stand_repo "$ZIEL_BACKUPS" "$ZIEL_GERAETESCHLUESSEL")" "$ZIEL_GERAETESCHLUESSEL") || lokal='[]'
        bekannt=$(printf '%s\n%s' "${lokal:-[]}" "$ZIEL_LISTE" | jq -s \
            '(.[0] | map(.id)) as $ids | any(.[1][]; .original as $o | any($ids[]; . == $o))')
        [ "$bekannt" = true ] || wartet=true
    fi
    { ziel_nimm_sperre && ziel_speichere; } || { ziel_gescheitert fehler; return 1; }
    # Was in den Staenden steht, liest die naechste Uebertragung: je Stand eine
    # Abfrage, und hier wartet ein Mensch.
    ziel_schreibe_staende "$ZIEL_LISTE"
    rm -f "$ZIEL_FREMDE"
    # Sonst tut es die Uebertragung, die gleich folgt.
    [ "$wartet" = true ] && ziel_merke_fremde
    ziel_schreibe "$ZIEL_BERICHT" "$(jq -cn --argjson ziel "$(ziel_anzeige)" --argjson w "$wartet" --arg jetzt "$(date -Iseconds)" \
        '{ziel: $ziel, eingerichtet: $jetzt, wartet: $w, status: (if $w then "wartet" else "neu" end)}')"
    ziel_ergebnis "$(jq -cn --argjson n "$ZIEL_ANZAHL" --arg z "$ZIEL_NEUESTER" --argjson w "$wartet" \
        '{ok: true, staende: $n, neuester: (if $z == "" then null else $z end), wartet: $w}')"
}

ziel_schreibe_staende() { # liste, ueber stdin: fuer ein Argument kann sie zu lang sein
    ziel_schreibe "$ZIEL_STAENDE" "$(jq -c --arg jetzt "$(date -Iseconds)" '{zeitpunkt: $jetzt, staende: map(del(.pfade))}' <<<"$1")"
}

# Die Staende am Ziel fuer die Oberflaeche. Was die vorige Liste wusste, bleibt.
ziel_merke_staende() {
    local liste
    STAND_FRIST_S=3600
    liste=$(stand_liste_mit_inhalt "$ZIEL_REPO" "$ZIEL_GERAETESCHLUESSEL" \
        "$(jq -c '.staende // []' "$ZIEL_STAENDE" 2>/dev/null || echo '[]')") || { STAND_FRIST_S=""; return 1; }
    STAND_FRIST_S=""
    ziel_schreibe_staende "$liste"
}

# --- Staende eines anderen Schluessels am Ziel (J87) -------------------------------
# restic zeigt nur das Repo, dessen Schluessel es hat. Gelesen wird deshalb das
# Verzeichnis: je Datei eine Zeile `<repo> TAB <pfad darin> TAB <bytes> TAB <zeit>`.
ziel_sftp_befehle() { # befehle auf stdin. BatchMode=no zuerst: -b schaltete sonst das Passwort ab
    LC_ALL=C timeout -k 10 "${1:-300}" sftp -q -F "$ZIEL_SITZUNG/ssh.conf" -o BatchMode=no -b - arasul-ziel 2>/dev/null
}
ziel_dateien_sftp() { # eigenes-repo
    local wurzel="${ZIEL_WURZEL#sftp:arasul-ziel:}" namen name x
    namen=$(printf 'cd "%s"\nls -1\n' "$wurzel" | ziel_sftp_befehle 60) || return 1
    namen=$(grep -xE 'staende-[0-9a-f]{16}' <<<"$namen" | grep -vxF "$1")
    [ -n "$namen" ] || return 0
    # Ein Ordner nach dem anderen statt `*`: so kommt jeder in wenigen Antworten.
    # `-` davor: ein fehlender Ordner haelt die Liste nicht auf.
    {
        printf 'cd "%s"\n' "$wurzel"
        for name in $namen; do
            printf -- '-ls -ln %s/\n' "$name" "$name/index" "$name/keys" "$name/snapshots"
            for x in {0..9} {a..f}; do printf -- "-ls -ln $name/data/$x%s/\n" {0..9} {a..f}; done
        done
    } | ziel_sftp_befehle | awk -v jahr="$(date +%Y)" -v heute="$(date -d "@$(($(date +%s) + 86400))" +%Y%m%d)" '
        # Ohne Jahr (Uhrzeit statt Jahr) ist es das letzte halbe Jahr.
        /^-/ && NF == 9 {
            m = (index("JanFebMarAprMayJunJulAugSepOctNovDec", $6) + 2) / 3
            j = $8
            if (j ~ /:/) { j = jahr; if (sprintf("%04d%02d%02d", j, m, $7) > heute) j-- }
            n = index($9, "/")
            printf "%s\t%s\t%s\t%04d-%02d-%02dT00:00:00Z\n", substr($9, 1, n - 1), substr($9, n + 1), $5, j, m, $7
        }'
}
# Eine Seite der Liste eines Buckets. Der Zugang geht ueber stdin, nie in die
# Befehlszeile; die Abfrage ist sortiert, wie die Signatur sie verlangt.
ziel_s3_seite() { # praefix trenner fortsetzung
    local abfrage
    abfrage=$(jq -rn --arg p "$1" --arg t "$2" --arg w "$3" '
        (if $w == "" then "" else "continuation-token=" + ($w | @uri) + "&" end)
        + (if $t == "" then "" else "delimiter=" + ($t | @uri) + "&" end) + "list-type=2&prefix=" + ($p | @uri)')
    jq -r --arg url "$(ziel_feld endpunkt)/$(ziel_feld bucket)?$abfrage" --arg ca "${RESTIC_CACERT:-}" '
        "url = \($url | tojson)", "user = \(.zugangs_id + ":" + .geheimnis | tojson)",
        "aws-sigv4 = \("aws:amz:" + (if (.region // "") == "" then "us-east-1" else .region end) + ":s3" | tojson)",
        (if $ca == "" then empty else "cacert = \($ca | tojson)" end)' <<<"$ZIEL_JSON" \
        | curl -q -sS --fail --globoff --max-time 60 --proto '=https' -K - 2>/dev/null
}
ziel_s3_liste() { # praefix [trenner]
    local weiter='' seite n
    for n in $(seq 500); do
        seite=$(ziel_s3_seite "$1" "${2:-}" "$weiter") || return 1
        # Je Eintrag eine Zeile.
        tr -d '\r\n' <<<"$seite" | sed -e 's/<Contents>/\n&/g' -e 's/<CommonPrefixes>/\n&/g'
        echo
        grep -q '<IsTruncated>true' <<<"$seite" || return 0
        weiter=$(tr -d '\r\n' <<<"$seite" | sed -n 's/.*<NextContinuationToken>\([^<]*\)<.*/\1/p')
        [ -n "$weiter" ] || return 1
    done
    return 1
}
ziel_dateien_s3() { # eigenes-repo
    local wurzel="${ZIEL_WURZEL#s3:"$(ziel_feld endpunkt)/$(ziel_feld bucket)"/}" namen name liste
    liste=$(ziel_s3_liste "$wurzel/" /) || return 1
    namen=$(sed -nE 's#^<CommonPrefixes>.*<Prefix>.*/(staende-[0-9a-f]{16})/</Prefix>.*#\1#p' <<<"$liste" | grep -vxF "$1" | sort -u)
    for name in $namen; do
        liste=$(ziel_s3_liste "$wurzel/$name/") || return 1
        awk -v name="$name" -v vorn="$wurzel/$name/" '
            function feld(t,  r) { r = substr($0, index($0, "<" t ">") + length(t) + 2); return substr(r, 1, index(r, "<") - 1) }
            /^<Contents>/ { printf "%s\t%s\t%s\t%sZ\n", name, substr(feld("Key"), length(vorn) + 1), feld("Size"), substr(feld("LastModified"), 1, 19) }' <<<"$liste"
    done
}
ziel_merke_fremde() {
    local eigenes="${ZIEL_REPO##*/}" dateien liste
    if [ "$(ziel_feld art)" = s3 ]; then dateien=$(ziel_dateien_s3 "$eigenes"); else dateien=$(ziel_dateien_sftp "$eigenes"); fi \
        && liste=$(jq -Rsc '
            split("\n") | map(select(length > 0) | split("\t") | {name: .[0], stand: (.[1] | startswith("snapshots/")), bytes: (.[2] | tonumber), zeit: .[3]})
            | group_by(.name) | map(([.[] | select(.stand) | .zeit] | sort) as $z
                | {name: .[0].name, anzahl: ($z | length), bytes: (map(.bytes) | add), aeltester: $z[0], neuester: $z[-1]})' <<<"$dateien") \
        && ziel_schreibe "$ZIEL_FREMDE" "$(jq -c --arg jetzt "$(date -Iseconds)" '{zeitpunkt: $jetzt, staende: .}' <<<"$liste")" \
        || ziel_log "[WARNING] ob am Ziel Staende eines anderen Schluessels liegen, liess sich nicht lesen"
    return 0
}

ziel_entfernen() {
    [ -f "$ZIEL_DATEI" ] && { ziel_nimm_sperre || ziel_log "[WARNING] die laufende Uebertragung endet nicht"; }
    rm -f "$ZIEL_DATEI" "$ZIEL_BERICHT" "$ZIEL_STAENDE" "$ZIEL_FREMDE"
    ziel_log "Ziel vergessen; was dort liegt, bleibt"
}

ziel_fortsetzen() {
    [ -f "$ZIEL_DATEI" ] || return 0
    ziel_melde 'if .wartet then .wartet = false | .status = "neu" else . end'
}

# --- Uebertragen -----------------------------------------------------------------
# Setzt ZIEL_ART bei einem Fehler, sonst ZIEL_STAND (Zeitpunkt des Stands).
ziel_einmal() {
    local quelle liste id rc=0
    quelle=$(stand_repo "$ZIEL_BACKUPS" "$ZIEL_GERAETESCHLUESSEL") || { ZIEL_ART=schluessel_fehlt; return 1; }
    liste=$(stand_restic "$quelle" "$ZIEL_GERAETESCHLUESSEL" --no-lock snapshots --json --tag "$STAND_TAG" 2>/dev/null) || liste=''
    # Nie ein Stand von vor einem Zurueckholen: der gehoert zu diesem Geraet.
    id=$(jq -r '[.[] | select((.tags // []) | any(. == "vorher") | not)] | sort_by(.time) | .[-1].id // ""' <<<"${liste:-[]}")
    [ -n "$id" ] || { ZIEL_ART=kein_stand; return 1; }
    ZIEL_STAND=$(jq -r --arg id "$id" '.[] | select(.id == $id) | .time' <<<"$liste")
    ziel_bereit || return 1
    # Vor dem Uebertragen: ist das Ziel voll, will man gerade das wissen.
    ziel_merke_fremde
    # Sperren eines abgebrochenen Laufs; lebende laesst restic stehen.
    STAND_FRIST_S=600
    stand_restic "$ZIEL_REPO" "$ZIEL_GERAETESCHLUESSEL" unlock >/dev/null 2>&1 || true
    STAND_FRIST_S="$ZIEL_FRIST_S"
    ziel_restic "$ZIEL_REPO" "$ZIEL_GERAETESCHLUESSEL" copy --no-lock --retry-lock 5m \
        --from-repo "$quelle" --from-password-file "$ZIEL_GERAETESCHLUESSEL" "$id" || rc=$?
    STAND_FRIST_S=""
    [ "$rc" = 0 ] && return 0
    ZIEL_ART=$(ziel_fehlerart "$ZIEL_SAGT" "$rc")
    [ "$rc" = 124 ] && ZIEL_ART=zeitlimit
    ziel_log "[WARNING] $(tail -n 4 <<<"$ZIEL_SAGT" | tr '\n' ' ')"
    if [ "$ZIEL_ART" = voll ] || [ "$ZIEL_ART" = abgelehnt ]; then
        # Was der abgebrochene Lauf hinterliess, gehoert zu keinem Stand. Es
        # soll das Ziel nicht verstopfen; gelingt das nicht, bleibt es beim Fehler.
        STAND_FRIST_S=3600
        stand_restic "$ZIEL_REPO" "$ZIEL_GERAETESCHLUESSEL" unlock >/dev/null 2>&1 || true
        stand_restic "$ZIEL_REPO" "$ZIEL_GERAETESCHLUESSEL" prune --max-repack-size 0 >/dev/null 2>&1 || true
        STAND_FRIST_S=""
    fi
    return 1
}

ziel_uebertragen() {
    local versuch beginn hinweis=null gelungen=false frei=false
    [ -f "$ZIEL_DATEI" ] || return 0
    exec 8>"$ZIEL_ORDNER/.sperre"
    # Das `timeout` von busybox laesst bis zu einer Sekunde einen Waechter zurueck,
    # der die geerbte Sperre eines beendeten Laufs noch haelt.
    for _ in $(seq 8); do
        flock -n 8 && { frei=true; break; }
        sleep 0.3
    done
    if [ "$frei" = false ]; then
        ziel_log "es laeuft schon eine Uebertragung"
        return 0
    fi
    echo "$$" >"$ZIEL_ORDNER/.lauf"
    if [ "$(jq -r '.wartet // false' "$ZIEL_BERICHT" 2>/dev/null)" = true ]; then
        ziel_log "am Ziel liegen Staende, die dieses Geraet nicht kennt -- es wartet auf eine Entscheidung"
        return 0
    fi
    beginn=$(date +%s)
    ziel_melde '.status = "laeuft" | .laeuft_seit = $jetzt'
    for versuch in 1 2; do
        ZIEL_ART=fehler
        if ! ziel_lade; then
            ZIEL_ART=zugang_unlesbar
            break
        fi
        if ziel_gueltig && ziel_oeffne && ziel_einmal; then
            gelungen=true
            break
        fi
        ziel_schliesse
        # Noch einmal nur, was in einer Minute anders sein kann.
        case "$versuch:$ZIEL_ART" in
            1:nicht_erreichbar|1:fehler) sleep "$ZIEL_PAUSE_S" ;;
            *) break ;;
        esac
    done
    # Waehrenddessen entfernt: dann gibt es nichts zu berichten.
    [ -f "$ZIEL_DATEI" ] || { rm -f "$ZIEL_BERICHT" "$ZIEL_STAENDE" "$ZIEL_FREMDE"; return 0; }
    if [ "$gelungen" != true ]; then
        ziel_melde '.status = "fehler" | .fehler = {art: $art, zeitpunkt: $jetzt, seit: (.fehler.seit // $jetzt)} | del(.laeuft_seit)' --arg art "$ZIEL_ART"
        ziel_log "[ERROR] nicht uebertragen (${ZIEL_ART}); der Stand auf diesem Geraet steht"
        return 1
    fi
    STAND_FRIST_S=14400
    stand_aufbewahren "$ZIEL_REPO" "$ZIEL_GERAETESCHLUESSEL" || {
        hinweis='"aufraeumen"'
        ziel_log "[WARNING] aeltere Staende am Ziel liessen sich nicht entfernen"
    }
    STAND_FRIST_S=""
    ziel_merke_staende || ziel_log "[WARNING] die Staende am Ziel liessen sich nicht auflisten"
    ziel_melde '.status = "ok" | .letzte = {zeitpunkt: $jetzt, stand: $stand, dauer_s: $dauer} | .hinweis = $hinweis | .staende = $n | del(.fehler, .laeuft_seit)' \
        --arg stand "$ZIEL_STAND" --argjson dauer "$(($(date +%s) - beginn))" --argjson hinweis "$hinweis" \
        --argjson n "$(jq '.staende | length' "$ZIEL_STAENDE" 2>/dev/null || echo 0)"
    ziel_log "Stand vom ${ZIEL_STAND%%.*} uebertragen, ${STAND_ENTFALLEN:-0} aeltere entfallen"
}

# Im Hintergrund, ohne dass der Aufrufer (backup.sh, das Backend) darauf wartet.
# Die Ausgabe geht ins Protokoll des Containers.
ziel_anstossen() {
    local protokoll="${ZIEL_PROTOKOLL:-/proc/1/fd/1}"
    [ -f "$ZIEL_DATEI" ] || return 0
    { : >>"$protokoll"; } 2>/dev/null || protokoll=/dev/null
    # 9 ist die Sperre von backup.sh: sie darf nicht mitwandern.
    # shellcheck disable=SC2016
    setsid bash -c 'echo 1000 >/proc/self/oom_score_adj 2>/dev/null; exec "$0" uebertragen' "$ZIEL_SELBST" \
        </dev/null >>"$protokoll" 2>&1 9>&- &
}

# --- Die Staende am Ziel, auch die einer frueheren Installation --------------------
ziel_staende() {
    local datei='' roh kandidat liste gefunden=false
    ziel_lade || { ziel_gescheitert kein_ziel; return 1; }
    { ziel_gueltig && ziel_oeffne; } || { ziel_gescheitert fehler; return 1; }
    if [ -n "${ARASUL_WIEDERHERSTELLUNGSCODE:-}" ]; then
        roh=$(printf '%s' "$ARASUL_WIEDERHERSTELLUNGSCODE" | tr -d ' \t\r\n-')
        unset ARASUL_WIEDERHERSTELLUNGSCODE
        datei="$ZIEL_SITZUNG/code"
        for kandidat in "$roh" "$(tr '[:lower:]' '[:upper:]' <<<"$roh")" "$(tr '[:upper:]' '[:lower:]' <<<"$roh")"; do
            (umask 077; printf '%s' "$kandidat" >"$datei")
            if ziel_bereit "$datei" nicht-anlegen; then gefunden=true; break; fi
            # Steht dort kein Repo zu diesem Code, kommt der naechste dran; ein
            # Ziel, das nicht antwortet, wird nicht dreimal gefragt.
            case "$ZIEL_ART" in kein_repo|repo_unlesbar) ;; *) break ;; esac
        done
        if [ "$gefunden" != true ]; then
            case "$ZIEL_ART" in kein_repo|repo_unlesbar) ZIEL_ART=code_passt_nicht ;; esac
            ziel_gescheitert "$ZIEL_ART"
            return 1
        fi
    else
        datei="$ZIEL_GERAETESCHLUESSEL"
        ziel_bereit || { ziel_gescheitert "$ZIEL_ART"; return 1; }
    fi
    STAND_FRIST_S=3600
    liste=$(stand_liste_mit_inhalt "$ZIEL_REPO" "$datei" "$(jq -c '.staende // []' "$ZIEL_STAENDE" 2>/dev/null || echo '[]')") \
        || { ziel_grund; ziel_gescheitert "$ZIEL_ART"; return 1; }
    ziel_ergebnis "$(jq -c '{ok: true, staende: map(del(.pfade))}' <<<"$liste")"
}

# --- Der Schluessel, zum Wegschliessen -----------------------------------------------
ziel_schluessel() {
    if [ "$(cat "$ZIEL_BESTAETIGT" 2>/dev/null)" = "$(stand_abdruck "$ZIEL_GERAETESCHLUESSEL")" ]; then
        ziel_gescheitert schon_bestaetigt
        return 1
    fi
    [ -s "$ZIEL_GERAETESCHLUESSEL" ] || { ziel_gescheitert schluessel_fehlt; return 1; }
    # In Gruppen zu vier, wie scripts/lib/wiederherstellungscode.sh.
    ziel_ergebnis "$(tr -d ' \t\r\n' <"$ZIEL_GERAETESCHLUESSEL" | sed -E 's/(.{4})/\1-/g; s/-$//' | jq -Rc '{ok: true, code: .}')"
}

ziel_schluessel_bestaetigt() {
    mkdir -p "$ZIEL_ORDNER" && chmod 700 "$ZIEL_ORDNER"
    stand_abdruck "$ZIEL_GERAETESCHLUESSEL" >"$ZIEL_BESTAETIGT" || return 1
    [ -f "$ZIEL_BERICHT" ] && ziel_melde '.schluessel_bestaetigt = true'
    return 0
}

ZIEL_SELBST="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/$(basename "${BASH_SOURCE[0]}")"
if [ "${BASH_SOURCE[0]}" = "$0" ]; then
    # Aufgerufen von ssh (SSH_ASKPASS): das Passwort vorlesen, sonst nichts.
    if [ -n "${ARASUL_ZIEL_SITZUNG:-}" ]; then
        cat "$ARASUL_ZIEL_SITZUNG/passwort"
        exit 0
    fi
    trap ziel_schliesse EXIT
    trap 'exit 143' TERM INT
    case "${1:-}" in
        pruefen) ziel_pruefen ;;
        setzen) ziel_setzen && { [ "$(cat "$ZIEL_BESTAETIGT" 2>/dev/null)" != "$(stand_abdruck "$ZIEL_GERAETESCHLUESSEL")" ] || ziel_melde '.schluessel_bestaetigt = true'; } ;;
        entfernen) ziel_entfernen ;;
        anstossen) ziel_anstossen ;;
        uebertragen) ziel_uebertragen ;;
        fortsetzen) ziel_fortsetzen ;;
        staende) ziel_staende ;;
        schluessel) ziel_schluessel ;;
        schluessel-bestaetigt) ziel_schluessel_bestaetigt ;;
        *) sed -n '42,58p' "$0"; exit 2 ;;
    esac
fi
