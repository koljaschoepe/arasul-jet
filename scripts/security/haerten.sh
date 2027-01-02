#!/bin/bash
# =============================================================================
# Haertung des Geraets: SSH und Firewall, ohne stille Fehler (J35, 25.09.2026)
# =============================================================================
# Bis zum 25.09.2026 rief der Bootstrap `harden-ssh.sh` und
# `setup-firewall.sh` ohne sudo auf, beide verlangen root, und `2>/dev/null`
# verschluckte die einzige Zeile, die das sagte. Im Protokoll stand
# "SSH-Hardening fehlgeschlagen (nicht kritisch)", und niemand erfuhr, warum.
# Und waere sie gelungen, laege SSH auf Port 2222, ohne dass das Ara-Kit davon
# wuesste -- es klopft beim naechsten Mal auf 22 und steht vor einer Wand.
#
# Deshalb hier, an einem Ort:
#
#   1. Root ist root, sonst `sudo -n` -- nie eine Passwortfrage, der Bootstrap
#      laeuft unbeaufsichtigt. Geht beides nicht, wird GESAGT, dass und warum
#      nicht, samt dem Befehl zum Nachholen.
#   2. Die Ausgabe der beiden Skripte wird gezeigt, eingerueckt, und nicht
#      weggeworfen. Scheitert eines, steht seine letzte Zeile in der Meldung.
#      Was die Paketverwaltung beim Einrichten von fail2ban schreibt, steht nur
#      im Protokoll (`ARASUL_PROTOKOLL`, J88); scheitert sie, steht es auch hier.
#   3. Der SSH-Port wird vor und nach der Haertung bei `sshd -T` erfragt. Hat
#      er sich geaendert, steht das als Warnung da (das Kit sammelt Zeilen mit
#      "Warnung" aus der Ausgabe des Installers ein und zeigt sie am Ende) und
#      als Zeile `ARASUL_SSH_PORT=<port>` fuer eine Maschine. Dazu schreibt
#      das Skript den Port nach `config/ssh-port` -- die Erstausgabe nennt ihn
#      von dort.
#   4. Der alte SSH-Port bleibt offen, bis sich jemand von einem anderen Rechner
#      ueber den neuen angemeldet hat (scripts/security/ssh-umzug.sh, J72). Bis
#      0.12.0 konnte die Haertung einen Server mit `ssh.socket` aussperren.
#
# Schalter (Umgebung vor `.env`): ENABLE_SSH_HARDENING, ENABLE_FIREWALL
# (Vorgabe true), SSH_PORT (Vorgabe 2222), NODE_ENV (nur `production` haertet).
#
# EINE AKTUALISIERUNG HAERTET NICHT NACH (J35, 27.09.2026). Mit
# `--aktualisierung` (gesetzt vom Bootstrap, wenn `install.sh` ein vorhandenes
# Geraet uebernommen hat) bleiben SSH, ufw und fail2ban, wie sie sind. Am
# 26.09.2026 hat das Update von 0.8.10 auf 0.8.11 am Orin SSH von 22 auf 2222
# gelegt, Passwoerter gesperrt und ufw samt fail2ban eingeschaltet -- auf einem
# Geraet, dessen Betreiber das nie gewaehlt hatte, und das Kit klopfte danach
# ins Leere. Wer es trotzdem will, sagt es ausdruecklich: `ARASUL_HAERTEN=ja`
# (bzw. `./install.sh --haerten`). Abwaehlen bei der Erstinstallation:
# `./install.sh --ssh-behalten` (das Kit: `--keep-ssh`), also
# ENABLE_SSH_HARDENING=false und ENABLE_FIREWALL=false.
#
# Jeder Weg hinaus schreibt EINEN Satz nach `config/ssh-satz`: was mit SSH
# geschah. Die Schlussmeldung (`scripts/util/erstausgabe.sh`) zeigt ihn.
#
# Rueckgabe: immer 0. Die Haertung ist wichtig, aber kein Grund, eine sonst
# gelungene Installation rot zu machen -- dafuer ist die Meldung da.
# =============================================================================
set -uo pipefail

WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$WURZEL" || exit 0

# Fuer den Selbsttest: dort gibt es weder sshd noch ein echtes sudo.
SUDO_BEFEHL="${ARASUL_SUDO:-sudo}"
SSHD_BEFEHL="${ARASUL_SSHD:-sshd}"

env_wert() {
    local wert="${!1:-}"
    if [ -z "$wert" ] && [ -f .env ]; then
        wert=$(grep "^$1=" .env 2>/dev/null | tail -1 | cut -d'=' -f2- || true)
        case "$wert" in
            "'"*"'") wert="${wert#\'}"; wert="${wert%\'}" ;;
            '"'*'"') wert="${wert#\"}"; wert="${wert%\"}" ;;
        esac
    fi
    printf '%s' "${wert:-${2:-}}"
}

info()    { printf '[INFO] %s\n' "$*"; }
gut()     { printf '[OK] %s\n' "$*"; }
warnung() { printf '[WARNUNG] %s\n' "$*"; }

AKTUALISIERUNG=false
for arg in "$@"; do
    case "$arg" in
        --aktualisierung) AKTUALISIERUNG=true ;;
    esac
done

NODE_ENV_WERT="$(env_wert NODE_ENV)"
SSH_HAERTEN="$(env_wert ENABLE_SSH_HARDENING true)"
FIREWALL="$(env_wert ENABLE_FIREWALL true)"
SSH_PORT_SOLL="$(env_wert SSH_PORT 2222)"
AUSDRUECKLICH="$(env_wert ARASUL_HAERTEN nein)"

# Wie kommen wir an root? Leer heisst: gar nicht.
ALS_ROOT=()
if [ "$(id -u)" -eq 0 ]; then
    ALS_ROOT=(env)
elif command -v "$SUDO_BEFEHL" >/dev/null 2>&1 && "$SUDO_BEFEHL" -n true 2>/dev/null; then
    ALS_ROOT=("$SUDO_BEFEHL" -n)
fi

# `sshd -T` nennt die wirksame Einstellung; es braucht root. Ohne root bleibt
# der Blick in die Dateien -- ungenauer, aber nie falsch herum geraten.
#
# Mit `-C`, einer gedachten Verbindung ueber den Port der Haertung: solange der
# alte Port offen ist, steht dort `Match LocalPort`, und OpenSSH 8.9 (Ubuntu 22.04,
# Jetson) antwortet ohne diese Angabe gar nicht. Gemeldet wurde dann Port 22.
sshd_wert() {
    if [ ${#ALS_ROOT[@]} -gt 0 ]; then
        "${ALS_ROOT[@]}" "$SSHD_BEFEHL" -T -C "user=$(id -un),host=anderswo,addr=192.0.2.1,laddr=192.0.2.2,lport=${SSH_PORT_SOLL}" 2>/dev/null | awk -v k="$1" '$1 == k { print $2; exit }'
    fi
}
# Die Einstellung kann etwas anderes sagen als der Dienst: bis 0.12.0 blieb SSH
# mit `ssh.socket` auf dem alten Port, waehrend in der Datei schon der neue stand.
# Es zaehlt, worauf SSH hoert.
ssh_umzug() {
    [ ${#ALS_ROOT[@]} -gt 0 ] && [ -f scripts/security/ssh-umzug.sh ] || return 0
    "${ALS_ROOT[@]}" bash scripts/security/ssh-umzug.sh "$1" 2>/dev/null || true
}
ssh_port_jetzt() {
    local port hoert
    # Mitten im Umzug sind zwei Ports offen: der neue ist der, den man sich merkt.
    port="$(ssh_umzug ziel)"
    [ -n "$port" ] || port="$(sshd_wert port)"
    hoert="$(ssh_umzug hoert)"
    if [ -n "$hoert" ] && ! grep -qx "${port:-keiner}" <<<"$hoert"; then
        port="$(sed -n 1p <<<"$hoert")"
    fi
    if [ -z "$port" ]; then
        port="$(cat /etc/ssh/sshd_config /etc/ssh/sshd_config.d/*.conf 2>/dev/null \
            | awk 'tolower($1) == "port" { print $2; exit }')"
    fi
    printf '%s' "${port:-22}"
}

# Der eine Satz fuer die Schlussmeldung, dazu der Port fuer Kit und Erstausgabe.
satz() {
    printf '%s\n' "$1" > config/ssh-satz 2>/dev/null || true
    info "SSH: $1"
}
port_merken() {
    printf '%s\n' "$1" > config/ssh-port 2>/dev/null || true
    echo "ARASUL_SSH_PORT=$1"
}
bleibt() {
    local port anmeldung=""
    port="$(ssh_port_jetzt)"
    case "$(sshd_wert passwordauthentication)" in
        yes) anmeldung=", Anmeldung mit Passwort erlaubt" ;;
        no) anmeldung=", Anmeldung nur mit Schluessel" ;;
    esac
    satz "SSH bleibt, wie es ist (Port ${port}${anmeldung}): $1."
    port_merken "$port"
}

if [ "$AKTUALISIERUNG" = true ] && [ "$AUSDRUECKLICH" != "ja" ]; then
    bleibt "eine Aktualisierung haertet nicht nach, auch ufw und fail2ban bleiben unberuehrt (haerten: ./install.sh --haerten)"
    exit 0
fi
if [ "$NODE_ENV_WERT" != "production" ]; then
    info "Haertung uebersprungen: NODE_ENV ist '${NODE_ENV_WERT:-leer}', nicht production"
    bleibt "kein Produktivbetrieb (NODE_ENV=${NODE_ENV_WERT:-leer}), also keine Haertung"
    exit 0
fi
if [ "$SSH_HAERTEN" != "true" ] && [ "$FIREWALL" != "true" ]; then
    info "Haertung uebersprungen: ENABLE_SSH_HARDENING und ENABLE_FIREWALL stehen auf false"
    bleibt "die Haertung ist abgewaehlt (--ssh-behalten bzw. --keep-ssh)"
    exit 0
fi
if [ ${#ALS_ROOT[@]} -eq 0 ]; then
    warnung "Haertung uebersprungen: sie braucht root, und 'sudo -n' verlangt hier ein Passwort (oder sudo fehlt)."
    warnung "  SSH bleibt, wie es ist (Passwort-Anmeldung erlaubt, Port unveraendert), und es gibt keine Firewall."
    warnung "  Nachholen: sudo bash ${WURZEL}/scripts/security/haerten.sh"
    bleibt "fuer die Haertung fehlt sudo ohne Passwort"
    exit 0
fi

# Fuehrt ein Skript als root aus, zeigt seine Ausgabe eingerueckt und gibt
# seinen Rueckgabewert weiter. Die letzte nicht leere Zeile ist der Grund.
LETZTE_ZEILE=""
ausfuehren() {
    local ausgabe rc
    ausgabe="$("${ALS_ROOT[@]}" ${ARASUL_PROTOKOLL:+env "ARASUL_PROTOKOLL=$ARASUL_PROTOKOLL"} bash "$@" 2>&1)"
    rc=$?
    [ -n "$ausgabe" ] && printf '%s\n' "$ausgabe" | sed 's/^/    /'
    LETZTE_ZEILE="$(printf '%s\n' "$ausgabe" | awk 'NF { z = $0 } END { print z }')"
    return $rc
}

PORT_VORHER="$(ssh_port_jetzt)"
PORT_VORHER="${PORT_VORHER:-22}"
PORT_FUER_FIREWALL="$PORT_VORHER"

SSH_GEHAERTET=false
FAIL2BAN=", fail2ban"
if [ "$SSH_HAERTEN" = "true" ]; then
    info "SSH-Haertung (Port ${SSH_PORT_SOLL}, nur Schluessel, fail2ban)..."
    ausfuehren scripts/security/harden-ssh.sh --port "$SSH_PORT_SOLL" --non-interactive
    rc=$?
    if [ "$rc" -eq 0 ]; then
        SSH_GEHAERTET=true
        gut "SSH gehaertet"
    elif [ "$rc" -eq 3 ]; then
        SSH_GEHAERTET=true
        FAIL2BAN=""
        warnung "SSH gehaertet, aber ohne fail2ban: ${LETZTE_ZEILE}"
    else
        warnung "SSH-Haertung fehlgeschlagen: ${LETZTE_ZEILE:-ohne Ausgabe}"
        warnung "  Nachholen: sudo bash ${WURZEL}/scripts/security/harden-ssh.sh --port ${SSH_PORT_SOLL}"
    fi
else
    info "SSH-Haertung uebersprungen (ENABLE_SSH_HARDENING=${SSH_HAERTEN})"
fi

PORT_NACHHER="$(ssh_port_jetzt)"
PORT_NACHHER="${PORT_NACHHER:-$PORT_VORHER}"
PORT_FUER_FIREWALL="$PORT_NACHHER"
NOCH_OFFEN="$(ssh_umzug offen)"

if [ "$PORT_NACHHER" != "$PORT_VORHER" ]; then
    warnung "SSH-Port geaendert: ${PORT_VORHER} -> ${PORT_NACHHER}. Das Ara-Kit erreicht dieses Geraet ab jetzt mit --port ${PORT_NACHHER}."
    warnung "  Von Hand: ssh -p ${PORT_NACHHER} $(id -un)@<geraet>. Die laufende Sitzung bleibt bestehen."
fi
if [ -n "$NOCH_OFFEN" ]; then
    warnung "Port ${NOCH_OFFEN} bleibt offen, bis Sie sich einmal ueber ${PORT_NACHHER} angemeldet haben, und schliesst dann von selbst."
    warnung "  Kommen Sie dort nicht an, sperrt ihn eine Firewall davor (etwa beim Anbieter): dort ${PORT_NACHHER}/tcp freigeben."
fi
port_merken "$PORT_NACHHER"

mit_firewall=""
if [ "$FIREWALL" = "true" ]; then
    # Im privaten Netz (J69) bleiben 80 und 443 fuer das Internet zu.
    nur_privat=()
    was_offen="80, 443, mDNS, Tailscale"
    if [ "$(env_wert ARASUL_ZUGANG)" = privat ]; then
        nur_privat=(--privat "$(env_wert ARASUL_BIND_ADRESSE 127.0.0.1)")
        was_offen="sonst nur das private Netz"
    fi
    info "Firewall (ufw: SSH ${PORT_FUER_FIREWALL}, ${was_offen})..."
    if ausfuehren scripts/security/setup-firewall.sh --ssh-port "$PORT_FUER_FIREWALL" --non-interactive "${nur_privat[@]+"${nur_privat[@]}"}"; then
        gut "Firewall aktiv"
        mit_firewall=" und Firewall (ufw)"
    else
        warnung "Firewall-Setup fehlgeschlagen: ${LETZTE_ZEILE:-ohne Ausgabe}"
        warnung "  Nachholen: sudo bash ${WURZEL}/scripts/security/setup-firewall.sh --ssh-port ${PORT_FUER_FIREWALL}"
    fi
else
    info "Firewall-Setup uebersprungen (ENABLE_FIREWALL=${FIREWALL})"
fi

noch=""
[ -z "$NOCH_OFFEN" ] || noch=" Port ${NOCH_OFFEN} schliesst nach der ersten Anmeldung ueber ${PORT_NACHHER}."
if [ "$SSH_GEHAERTET" = "true" ]; then
    satz "SSH gehaertet: Port ${PORT_VORHER} -> ${PORT_NACHHER}, Anmeldung nur mit Schluessel${FAIL2BAN}${mit_firewall} (abwaehlbar mit ./install.sh --ssh-behalten).${noch}"
elif [ "$SSH_HAERTEN" = "true" ]; then
    satz "SSH bleibt, wie es ist (Port ${PORT_NACHHER}): die Haertung ging nicht durch, Grund und Nachholen stehen weiter oben${mit_firewall:+, eingerichtet wurde nur die Firewall}."
else
    satz "SSH bleibt auf Port ${PORT_NACHHER}${mit_firewall:+, eingerichtet wurde nur die Firewall (ufw)}."
fi
exit 0
