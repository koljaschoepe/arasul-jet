#!/bin/bash
# =============================================================================
# SSH zieht um, ohne jemanden auszusperren (J72, 31.12.2026)
# =============================================================================
# Bis 0.12.0 schrieb `harden-ssh.sh` den neuen Port und rief `systemctl restart
# sshd`. Auf Ubuntu ab 22.10 haelt `ssh.socket` den Port und einen Dienst `sshd`
# gibt es nicht: SSH blieb auf 22, die Firewall liess nur 2222 herein, und der
# Server war von aussen zu.
#
# Deshalb in zwei Schritten:
#
#   1. zwischen  sshd hoert auf dem neuen UND dem alten Port. Am neuen gelten die
#                Regeln der Haertung (nur Schluessel, nur dieser Benutzer), am
#                alten gilt alles, wie es war. Antwortet der neue Port nicht, ist
#                die alte Einstellung sofort wieder da.
#   2. fertig    Sobald sich der Benutzer von einem ANDEREN Rechner ueber den
#                neuen Port angemeldet hat, schliesst der alte, und die Regeln
#                gelten ueberall. Das prueft alle 15 Sekunden
#                `arasul-ssh-umzug.timer`; danach raeumt er sich selbst weg.
#
# WARUM EINE ECHTE ANMELDUNG und nicht nur "der Port ist offen": ob die Firewall
# des Anbieters den neuen Port durchlaesst und ob der Schluessel passt, weiss der
# Server nicht. Wer 2222 nie erreicht, behaelt seinen alten Zugang.
#
# Aufruf (root):
#   ssh-umzug.sh hoert         Ports, auf denen SSH wirklich hoert, je Zeile
#   ssh-umzug.sh offen         der alte Port, solange er noch offen ist
#   ssh-umzug.sh ziel          der neue Port, solange der alte noch offen ist
#   ssh-umzug.sh pruefen       schliesst den alten Port, wenn der neue belegt ist
#   ssh-umzug.sh abschliessen  schliesst ihn sofort, ohne auf den Beleg zu warten
#
# `harden-ssh.sh` und `setup-firewall.sh` laden diese Datei mit `source`. Der
# Timer ruft eine Kopie unter /usr/local/lib/arasul: der Fassungsordner zieht bei
# jeder Aktualisierung um, und root soll nichts ausfuehren, was ein Benutzer
# aendern kann.
# =============================================================================

SSHD_KONFIG=/etc/ssh/sshd_config
SSHD_ORDNER=/etc/ssh/sshd_config.d
# `00-`, damit unsere Angabe gilt: sshd nimmt die ERSTE, und auf Mietservern
# steht `PasswordAuthentication yes` in `50-cloud-init.conf`. Bis 0.12.0 hiess
# die Datei `99-arasul-hardening.conf` und verlor dagegen.
SSHD_REGELN="${SSHD_ORDNER}/00-arasul-hardening.conf"
SSHD_REGELN_ALT="${SSHD_ORDNER}/99-arasul-hardening.conf"
SSH_BANNER=/etc/ssh/arasul_banner
FAIL2BAN_REGEL=/etc/fail2ban/jail.d/arasul-ssh.conf
UMZUG_STAND="${ARASUL_SSH_UMZUG_STAND:-/var/lib/arasul/ssh-umzug}"
UMZUG_KOPIE=/usr/local/lib/arasul/ssh-umzug.sh
UMZUG_EINHEIT=/etc/systemd/system/arasul-ssh-umzug

# --- Was laeuft gerade? -------------------------------------------------------
_ssh_socket() { systemctl is-active --quiet ssh.socket 2>/dev/null; }

_ssh_dienst() {
  local d
  for d in ssh sshd; do
    if systemctl cat "${d}.service" >/dev/null 2>&1; then echo "$d"; return 0; fi
  done
  return 1
}

# Die Ports, auf denen SSH WIRKLICH hoert. Nicht `sshd -T`: das liest die
# Dateien, und zwischen Datei und Wirklichkeit lag genau der Fehler.
ssh_hoert() {
  local dienst pid=0 muster='"sshd"'
  dienst="$(_ssh_dienst || true)"
  [ -z "$dienst" ] || pid="$(systemctl show -p MainPID --value "${dienst}.service" 2>/dev/null || true)"
  # Nur der Hauptprozess: auch eine Sitzung kann lauschen (Weiterleitungen).
  case "$pid" in ''|0|*[!0-9]*) ;; *) muster="pid=${pid}," ;; esac
  {
    if _ssh_socket; then
      systemctl show -p Listen --value ssh.socket 2>/dev/null | sed -nE 's/.*:([0-9]+) \(Stream\).*/\1/p'
    fi
    ss -Hltnp 2>/dev/null | awk -v m="$muster" 'index($0, m) && $4 !~ /^(127\.|\[::1\])/ { sub(/.*:/, "", $4); print $4 }'
  } | sort -nu
}

_ssh_neu_laden() {
  local dienst
  mkdir -p /run/sshd # ohne ihn lehnt sshd jede Einstellung ab
  systemctl daemon-reload
  if _ssh_socket; then
    # Die Ports von ssh.socket erzeugt Ubuntu beim daemon-reload aus der
    # sshd-Einstellung. Der laufende Dienst haelt die alten fest und muss zuerst
    # weg; offene Sitzungen bleiben (KillMode=process).
    systemctl stop ssh.service
    systemctl restart ssh.socket
  else
    dienst="$(_ssh_dienst)" || return 1
    systemctl restart "${dienst}.service"
  fi
}

# Meldet sich auf diesem Port ein SSH-Server? Bis zu zehn Sekunden.
_ssh_antwortet() { # <port>
  local port="$1" ziel frist=$((SECONDS + 10))
  while :; do
    if grep -qx "$port" <<<"$(ssh_hoert)"; then
      while read -r ziel; do
        case "$ziel" in ''|'*'|0.0.0.0|'[::]') ziel=127.0.0.1 ;; '['*) ziel="${ziel#[}"; ziel="${ziel%]}" ;; esac
        # shellcheck disable=SC2016
        if timeout 5 bash -c 'exec 3<>"/dev/tcp/$0/$1" && IFS= read -r z <&3 && [[ "$z" == SSH-* ]]' "$ziel" "$port" 2>/dev/null; then return 0; fi
      done <<<"$(ss -Hltn 2>/dev/null | awk -v p=":${port}" 'substr($4, length($4) - length(p) + 1) == p { print substr($4, 1, length($4) - length(p)) }')"
    fi
    [ "$SECONDS" -lt "$frist" ] || return 1
    sleep 1
  done
}

# --- Die Regeln ---------------------------------------------------------------
_ssh_sichern() { # setzt SSH_SICHERUNG
  SSH_SICHERUNG="$(mktemp -d "/etc/ssh/backup_$(date +%Y%m%d_%H%M%S)_XXXX")" || return 1
  cp -a "$SSHD_KONFIG" "${SSH_SICHERUNG}/" || return 1
  mkdir -p "$SSHD_ORDNER"
  cp -a "$SSHD_ORDNER" "${SSH_SICHERUNG}/"
}

_ssh_zurueck() {
  rm -f "$SSHD_REGELN"
  cp -a "${SSH_SICHERUNG}/sshd_config" "$SSHD_KONFIG"
  cp -a "${SSH_SICHERUNG}/sshd_config.d/." "${SSHD_ORDNER}/"
  _ssh_neu_laden || true
}

_ssh_anmeldung() { # <benutzer> [einrueckung]
  sed "s/^/${2:-}/" <<REGELN
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
PermitRootLogin no
KerberosAuthentication no
GSSAPIAuthentication no
MaxAuthTries 3
MaxSessions 5
X11Forwarding no
AllowTcpForwarding no
AllowAgentForwarding no
PermitTunnel no
AllowUsers $1
Banner ${SSH_BANNER}
REGELN
}

_ssh_regeln() { # <neuer port> <benutzer> <alte ports, leer = fertig>
  local neu="$1" benutzer="$2" alte="$3" port datei
  # `Port` zaehlt jede Zeile mit, also gibt es ihn genau einmal: hier.
  for datei in "$SSHD_KONFIG" "$SSHD_ORDNER"/*.conf; do
    [ -f "$datei" ] || continue
    sed -i -E 's/^[[:space:]]*([Pp][Oo][Rr][Tt][[:space:]=])/# Arasul: \1/' "$datei"
  done
  rm -f "$SSHD_REGELN_ALT"
  {
    echo "# Arasul, SSH-Haertung (scripts/security/ssh-umzug.sh). Nicht von Hand aendern."
    echo "Port ${neu}"
    for port in $alte; do echo "Port ${port}"; done
    # VERBOSE nennt zu jeder Verbindung den Port: daran haengt der Beleg.
    echo "LogLevel VERBOSE"
    if [ -n "$alte" ]; then
      echo "# Am alten Port gilt alles wie vorher, bis sich jemand ueber ${neu} angemeldet hat."
      echo "Match LocalPort ${neu}"
      _ssh_anmeldung "$benutzer" '    '
      echo "Match all"
    else
      _ssh_anmeldung "$benutzer"
      echo "SyslogFacility AUTH"
      echo "LoginGraceTime 30"
      echo "UsePAM yes"
      echo "PermitUserEnvironment no"
    fi
  } > "$SSHD_REGELN"
  chmod 0644 "$SSHD_REGELN"
}

# Gelten die Regeln am neuen Port wirklich? sshd sagt es selbst.
_ssh_regeln_gelten() { # <neuer port> <benutzer>
  local wirksam
  wirksam="$(sshd -T -C "user=$2,host=anderswo,addr=192.0.2.1,laddr=192.0.2.2,lport=$1" 2>/dev/null)" || return 1
  grep -qx 'passwordauthentication no' <<<"$wirksam" &&
    grep -qx 'permitrootlogin no' <<<"$wirksam" &&
    grep -qx "allowusers $2" <<<"$wirksam"
}

_fail2ban_regel() { # <port[,port]>
  mkdir -p "$(dirname "$FAIL2BAN_REGEL")"
  {
    printf '[sshd]\nenabled = true\nport = %s\nfilter = sshd\n' "$1"
    # Ohne rsyslog (Debian) gibt es kein auth.log, und fail2ban startete nicht.
    if [ -f /var/log/auth.log ]; then echo 'logpath = /var/log/auth.log'; else echo 'backend = systemd'; fi
    printf 'maxretry = 3\nbantime = 3600\nfindtime = 600\nignoreip = 127.0.0.1/8 ::1 172.30.0.0/24\n'
  } > "$FAIL2BAN_REGEL"
}

# --- Der Umzug ----------------------------------------------------------------
_stand() { sed -n "s/^$1=//p" "$UMZUG_STAND" 2>/dev/null || true; }

ssh_umziehen() { # <neuer port> <benutzer>; 0 = der neue Port antwortet
  local neu="$1" benutzer="$2" alte port
  mkdir -p /run/sshd
  alte="$(ssh_hoert | grep -vx "$neu" | tr '\n' ' ' | sed 's/ $//')" || true
  _ssh_sichern || { echo "Die SSH-Einstellung laesst sich nicht sichern"; return 1; }
  echo "  Sicherung der SSH-Einstellung: ${SSH_SICHERUNG}"
  _ssh_regeln "$neu" "$benutzer" "$alte"
  if ! sshd -t; then
    _ssh_zurueck
    echo "sshd nimmt die neue Einstellung nicht an, die alte gilt weiter"
    return 1
  fi
  if ! _ssh_regeln_gelten "$neu" "$benutzer"; then
    _ssh_zurueck
    echo "Die Regeln in ${SSHD_REGELN} greifen nicht (bindet ${SSHD_KONFIG} den Ordner ein?), die alte Einstellung gilt weiter"
    return 1
  fi
  if ! _ssh_neu_laden || ! _ssh_antwortet "$neu"; then
    _ssh_zurueck
    echo "SSH antwortet nicht auf Port ${neu}, die alte Einstellung gilt weiter"
    return 1
  fi
  for port in $alte; do
    if ! _ssh_antwortet "$port"; then
      _ssh_zurueck
      echo "SSH antwortet nicht mehr auf Port ${port}, die alte Einstellung gilt weiter"
      return 1
    fi
  done
  if [ -z "$alte" ]; then _umzug_wegraeumen; return 0; fi

  install -d -m 0755 "$(dirname "$UMZUG_STAND")" "$(dirname "$UMZUG_KOPIE")"
  printf 'NEU=%s\nALT=%s\nBENUTZER=%s\nSEIT=%s\n' "$neu" "$alte" "$benutzer" "$(date +%s)" > "$UMZUG_STAND"
  install -m 0755 "${BASH_SOURCE[0]}" "$UMZUG_KOPIE"
  cat > "${UMZUG_EINHEIT}.service" <<EINHEIT
[Unit]
Description=Arasul: alten SSH-Port schliessen, sobald der neue belegt ist

[Service]
Type=oneshot
ExecStart=${UMZUG_KOPIE} pruefen
EINHEIT
  cat > "${UMZUG_EINHEIT}.timer" <<'EINHEIT'
[Unit]
Description=Arasul: alten SSH-Port schliessen, sobald der neue belegt ist

[Timer]
OnActiveSec=15
OnUnitActiveSec=15
AccuracySec=1

[Install]
WantedBy=timers.target
EINHEIT
  systemctl daemon-reload
  systemctl enable --quiet arasul-ssh-umzug.timer
  systemctl restart arasul-ssh-umzug.timer
}

# Liest das Protokoll von sshd auf stdin und druckt die Adresse der letzten
# Anmeldung dieses Benutzers ueber diesen Port von einem anderen Rechner.
ssh_beleg() { # <port> <benutzer>
  awk -v p="$1" -v u="$2" '
    $1 == "Connection" && $2 == "from" && $4 == "port" && $6 == "on" && $8 == "port" {
      if ($9 == p && $3 != $7 && $3 !~ /^(127\.|::1$)/) da[$3 " " $5] = 1
    }
    $1 == "Accepted" && $3 == "for" && $4 == u && $5 == "from" && $7 == "port" {
      if (($6 " " $8) in da) von = $6
    }
    END { if (von != "") print von }'
}

_umzug_wegraeumen() {
  systemctl disable --quiet --now arasul-ssh-umzug.timer 2>/dev/null || true
  rm -f "$UMZUG_STAND" "$UMZUG_KOPIE" "${UMZUG_EINHEIT}.service" "${UMZUG_EINHEIT}.timer"
  systemctl daemon-reload 2>/dev/null || true
}

ssh_abschliessen() {
  local neu alte benutzer port offen
  [ -f "$UMZUG_STAND" ] || { echo "Kein SSH-Umzug offen."; return 0; }
  neu="$(_stand NEU)"; alte="$(_stand ALT)"; benutzer="$(_stand BENUTZER)"
  mkdir -p /run/sshd
  _ssh_sichern || return 1
  _ssh_regeln "$neu" "$benutzer" ''
  if ! sshd -t || ! _ssh_neu_laden || ! _ssh_antwortet "$neu"; then
    _ssh_zurueck
    # Nicht alle 15 Sekunden von vorn: das bliebe ein Dauerneustart von SSH.
    systemctl disable --quiet --now arasul-ssh-umzug.timer 2>/dev/null || true
    echo "Der alte SSH-Port ${alte} liess sich nicht schliessen und bleibt offen. Noch einmal: sudo ${UMZUG_KOPIE} abschliessen"
    return 1
  fi
  offen="$(ssh_hoert)"
  for port in $alte; do
    if grep -qx "$port" <<<"$offen"; then echo "SSH hoert weiter auf ${port}, bitte ${SSHD_KONFIG} ansehen"; continue; fi
    if command -v ufw >/dev/null 2>&1; then ufw delete limit "${port}/tcp" >/dev/null 2>&1 || true; fi
  done
  if [ -f "$FAIL2BAN_REGEL" ]; then
    _fail2ban_regel "$neu"
    systemctl restart fail2ban || true
  fi
  echo "SSH-Port ${alte} ist geschlossen, SSH laeuft nur noch auf ${neu} (nur Schluessel, nur ${benutzer})."
  _umzug_wegraeumen
}

ssh_umzug_pruefen() {
  local von jetzt
  [ -f "$UMZUG_STAND" ] || { _umzug_wegraeumen; return 0; }
  jetzt="$(date +%s)"
  # `sshd-session` heisst der Prozess je Verbindung seit OpenSSH 9.8.
  von="$(journalctl _COMM=sshd _COMM=sshd-session --since "@$(_stand SEIT)" -o cat --no-pager 2>/dev/null \
    | ssh_beleg "$(_stand NEU)" "$(_stand BENUTZER)")" || true
  if [ -z "$von" ]; then
    # Beim naechsten Mal nur ab hier lesen (zwei Minuten Vorlauf, so lange darf
    # eine Anmeldung dauern): der alte Port kann Wochen offen bleiben.
    if [ $((jetzt - 120)) -gt "$(_stand SEIT)" ]; then sed -i "s/^SEIT=.*/SEIT=$((jetzt - 120))/" "$UMZUG_STAND"; fi
    return 0
  fi
  echo "Anmeldung ueber Port $(_stand NEU) von ${von}: der alte Port schliesst."
  ssh_abschliessen
}

if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  set -uo pipefail
  PATH="$PATH:/usr/sbin:/sbin"
  [ "$(id -u)" -eq 0 ] || { echo "Das braucht root." >&2; exit 1; }
  case "${1:-}" in
    hoert) ssh_hoert ;;
    offen) _stand ALT ;;
    ziel) _stand NEU ;;
    pruefen) ssh_umzug_pruefen ;;
    abschliessen) ssh_abschliessen ;;
    *) echo "Aufruf: ssh-umzug.sh hoert | offen | ziel | pruefen | abschliessen" >&2; exit 2 ;;
  esac
fi
