#!/bin/bash
# =============================================================================
# Abgebrochen, wiederholt, gehaertet: und niemand ist ausgesperrt (J72)
# =============================================================================
# Laeuft in der CI (Job "Haertung") auf einem Laeufer mit KVM. Der Laeufer ist die
# zweite Adresse und klopft von aussen an, OHNE dass die VM dazwischen neu startet.
#
#   noble  Ubuntu 24.04, SSH ueber `ssh.socket`, Docker von get.docker.com:
#          die Installation wird als root zweimal abgebrochen (vor der `.env` und
#          mitten im Bau) und laeuft mit demselben Befehl zu Ende.
#   jammy  Ubuntu 22.04, SSH als Dienst, wie auf einem Jetson: nur die Haertung.
#
# Beide messen dasselbe:
#   1. Haelt jemand den neuen Port besetzt, ist die alte Einstellung wieder da.
#   2. Sperrt der Anbieter den neuen Port, bleibt der alte offen.
#   3. Am neuen Port: nur Schluessel, kein root. Wer dort abgewiesen wird,
#      schliesst den alten nicht.
#   4. Nach der ersten Anmeldung ueber den neuen schliesst der alte von selbst; eine
#      Sitzung darueber laeuft weiter. Firewall und fail2ban stehen.
#   5. Nach einem Neustart gilt dasselbe.
#
# Aufruf, als root auf einem WEGWERF-Rechner:
#   haertung-vm.sh <artefakt.tar.gz> <noble|jammy>
# =============================================================================
set -uo pipefail
ARTEFAKT="$(realpath "${1:?Artefakt fehlt}")"
VM_UBUNTU="${2:?noble oder jammy}"
VM_KERNE=4 VM_MB=8192
# `ssh_pwauth` schreibt `PasswordAuthentication yes` nach 50-cloud-init.conf, wie
# viele Anbieter: daran scheiterte das Abschalten der Passwoerter bis 0.12.0.
VM_CLOUD='ssh_pwauth: true
runcmd:
  - [groupadd, -f, docker]'
[ "$VM_UBUNTU" = jammy ] || VM_CLOUD='ssh_pwauth: true
runcmd:
  - [sh, -c, "curl -fsSL https://get.docker.com | sh"]'
# shellcheck source=scripts/test/vm.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/vm.sh"
SPERRE=(OUTPUT -p tcp -d "$V4" --dport 2222 -j REJECT)
aufraeumen() { iptables -D "${SPERRE[@]}" 2>/dev/null; vm_aufraeumen; }
trap aufraeumen EXIT
ende() {
  if [ "$rot" -ne 0 ]; then
    echo; echo "--- SSH in der VM"
    sleep 35 # die Drossel der Firewall ablaufen lassen, sonst sieht man nur sie
    local zustand='ss -Hltnp; systemctl status ssh.socket ssh.service arasul-ssh-umzug.timer --no-pager | head -60
      cat /etc/ssh/sshd_config.d/*.conf /var/lib/arasul/ssh-umzug; ufw status; fail2ban-client status sshd
      journalctl --no-pager -n 80 -u ssh -u ssh.socket -u arasul-ssh-umzug; docker ps -a'
    als_root "$zustand" 2>&1 || VM_SSH_PORT=2222 als_kunde "sudo -n bash -c '$zustand'" 2>&1 || tail -40 "$T/konsole"
    echo "Haertung ($VM_UBUNTU): ROT, ${rot} Pruefung(en)."; exit 1
  fi
  echo; echo "Haertung ($VM_UBUNTU): GRUEN"; exit 0
}
offen() { nc -z -w 3 "$V4" "$1" 2>/dev/null; }
# Welche Anmeldungen bietet der Server diesem Benutzer an? Ohne Schluessel gefragt.
angebot() { # <port> <benutzer>
  ssh -p "$1" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o PreferredAuthentications=none \
    -o ConnectTimeout=5 "$2@$V4" true 2>&1 </dev/null | sed -n 's/.*Permission denied (\(.*\)).*/\1/p'
}
neu() { VM_SSH_PORT=2222 als_kunde "$@"; }

abschnitt "Der Server: Ubuntu $VM_UBUNTU"
vm_starten || ende
kennung="$(als_root cat /proc/sys/kernel/random/boot_id)"
socket="$(als_root systemctl is-active ssh.socket)"
if [ "$VM_UBUNTU" = noble ]; then
  pruefe "SSH laeuft ueber ssh.socket" "$(ja [ "$socket" = active ])" "$socket"
  compose="$(als_root docker compose version --short)"
  pruefe "get.docker.com liefert Compose 5 oder neuer" "$(ja [ "$(cut -d. -f1 <<<"${compose#v}")" -ge 5 ])" "$compose"
else
  pruefe "SSH laeuft als Dienst" "$(nicht "$(ja [ "$socket" = active ])")" "$socket"
fi
als_root 'mkdir -p /root/arasul' && "${SSH[@]}" "root@$V4" 'tar xz -C /root/arasul --strip-components=1' < "$ARTEFAKT"

# --- 1. Es geht schief ----------------------------------------------------------------
abschnitt "1. Der neue Port ist besetzt: alles bleibt, wie es war"
stand='cat /etc/ssh/sshd_config /etc/ssh/sshd_config.d/* | cksum'
vor="$(als_root "$stand")"
als_root 'systemd-run -q --unit=belegt python3 -m http.server 2222; sleep 2'
aus="$(als_root 'ARASUL_SSH_USER=root bash /root/arasul/scripts/security/harden-ssh.sh --port 2222 --no-fail2ban --non-interactive' 2>&1)"; rc=$?
echo "$aus"
pruefe "die Haertung meldet den Fehler" "$(ja [ "$rc" -eq 1 ])" "Rueckgabe $rc: $(tail -1 <<<"$aus")"
pruefe "root kommt weiter ueber 22 herein" "$(ja als_root true)"
pruefe "die Einstellung ist die alte" "$(ja [ "$vor" = "$(als_root "$stand")" ])"
als_root 'systemctl stop belegt'
[ "$rot" -eq 0 ] || ende

# Ab hier sperrt der "Anbieter" den neuen Port.
iptables -I "${SPERRE[@]}"

# --- 2. Der Weg zur Haertung -------------------------------------------------------------
if [ "$VM_UBUNTU" = noble ]; then
  abschnitt "2. Zweimal abgebrochen, dann derselbe Befehl"
  BEFEHL='cd /root/arasul && ./install.sh --ohne-lokale-ki --benutzer-anlegen --passwort'
  # Ein Ordner an der Stelle von `.env.tmp` haelt den Lauf nach dem Umzug an.
  als_root 'mkdir /root/arasul/.env.tmp'
  als_root "$BEFEHL AbnahmeCi2026x" 2>&1 | tail -4
  als_root 'rmdir /root/arasul/.env.tmp /home/arasul/arasul/.env.tmp'
  pruefe "Abbruch vor der .env, der Benutzer ist da" "$(ja als_kunde 'test -x arasul/install.sh && test ! -e arasul/.env')"

  als_root "systemd-run -q --unit=versuch -p StandardOutput=file:/root/versuch.log -p StandardError=file:/root/versuch.log bash -c '$BEFEHL AbnahmeCi2026x'"
  frist=$((SECONDS + 600))
  until als_root 'grep -q "Wird hier gebaut" /root/versuch.log' || [ "$SECONDS" -ge "$frist" ]; do sleep 5; done
  sleep 20
  als_root 'systemctl kill -s KILL versuch; cat /root/versuch.log' | tail -15
  pruefe "Abbruch mitten im Bau, die .env steht" "$(ja als_kunde 'test -s arasul/.env')"
  pruefe "  noch ohne Firewall" "$(ja als_root '! grep -q "Status: active" <<<"$(sudo ufw status)"')"

  start=$SECONDS
  aus="$(als_root "$BEFEHL AbnahmeCi2026x" 2>&1)"; rc=$?
  tail -90 <<<"$aus"
  pruefe "derselbe Befehl als root laeuft zu Ende" "$(ja [ "$rc" -eq 0 ])" "Rueckgabe $rc, $(((SECONDS - start) / 60)) Minuten"
  pruefe "  er weiss, dass es weitergeht" "$(ja grep -q 'wurde nicht fertig' <<<"$aus")"
  pruefe "  er haelt es nicht fuer eine Aktualisierung" "$(nicht "$(ja grep -q 'haertet nicht nach' <<<"$aus")")"
  pruefe "  die Erstausgabe nennt Passwort, Schluessel und Code" \
    "$(ja [ "$(grep -cE 'Startpasswort AbnahmeCi2026x|aras_|Wiederherstellungscode' <<<"$aus")" -ge 3 ])"
  printf '%s\n' "$aus" > "$(dirname "$ARTEFAKT")/installation.txt"
  bash "$(dirname "${BASH_SOURCE[0]}")/installer-meldungen.sh" --ausgabe "$(dirname "$ARTEFAKT")/installation.txt" "$ARTEFAKT" || rot=$((rot + 1))
  PROTOKOLL='arasul/logs/bootstrap_*.log'
  pruefe "  der Zettel ist weg" "$(ja als_kunde '! test -e arasul/config/device/erstinstallation-offen')"
else
  abschnitt "2. Nur die Haertung"
  als_root 'bash /root/arasul/scripts/setup/benutzer-anlegen.sh /root/arasul' 2>&1
  aus="$(als_kunde 'cd arasul && NODE_ENV=production ARASUL_ZUGANG=privat bash scripts/security/haerten.sh' 2>&1)"
  echo "$aus"
  PROTOKOLL=/var/log/arasul-pakete.log
fi
# J88: die Hinweise der Paketverwaltung stehen im Protokoll und nur dort.
pruefe "fail2ban: Ausgabe der Paketverwaltung im Protokoll" \
  "$(ja als_kunde "sudo -n grep -hA 400 'Paketverwaltung: fail2ban' $PROTOKOLL | grep 'Setting up fail2ban'")"
pruefe "  und nicht auf dem Bildschirm" "$(nicht "$(ja grep -qE 'SyntaxWarning|Setting up fail2ban|Unpacking' <<<"$aus")")"
pruefe "gemeldet: SSH gehaertet, Port 2222" "$(ja [ "$(grep -cE '^ARASUL_SSH_PORT=2222$|SSH gehaertet: Port 22 -> 2222, Anmeldung nur mit Schluessel, fail2ban und Firewall' <<<"$aus")" -ge 2 ])"

# --- 3. Der Anbieter sperrt 2222 ------------------------------------------------------------
abschnitt "3. Der neue Port ist von aussen zu: der alte bleibt"
pruefe "2222 ist von hier aus zu (die Sperre wirkt)" "$(nicht "$(ja offen 2222)")"
sleep 35 # zwei Durchlaeufe des Timers, und ufw laesst sechs Verbindungen in 30 s zu
pruefe "root kommt weiter ueber 22 herein" "$(ja als_root true)"

# --- 4. Der neue Port --------------------------------------------------------------------------
abschnitt "4. Der neue Port, von einer zweiten Adresse"
iptables -D "${SPERRE[@]}"
sleep 30
"${SSH[@]}" "root@$V4" 'sleep 75; echo die alte Sitzung lebt' </dev/null > "$T/sitzung" 2>&1 &
SITZUNG=$!
pruefe "2222 bietet nur den Schluessel an" "$(ja [ "$(angebot 2222 arasul)" = publickey ])" "$(angebot 2222 arasul)"
pruefe "root kommt ueber 2222 nicht herein" "$(nicht "$(ja "${SSH[@]}" -p 2222 "root@$V4" true </dev/null)")"
sleep 25
pruefe "eine Abweisung schliesst 22 nicht" "$(ja offen 22)"
sleep 20
pruefe "arasul meldet sich ueber 2222 an" "$(ja neu true)"
frist=$((SECONDS + 60))
while offen 22 && [ "$SECONDS" -lt "$frist" ]; do sleep 6; done
pruefe "danach schliesst 22 von selbst" "$(nicht "$(ja offen 22)")"
wait "$SITZUNG"
pruefe "die Sitzung ueber 22 lief weiter" "$(ja grep -q lebt "$T/sitzung")"
sleep 30
pruefe "ohne Neustart der VM" "$(ja [ "$(neu cat /proc/sys/kernel/random/boot_id)" = "$kennung" ])"
regeln="$(neu 'sudo -n ufw status; sudo -n fail2ban-client status sshd; sudo -n cat /etc/fail2ban/jail.d/arasul-ssh.conf
  systemctl list-unit-files "arasul-ssh-umzug*" --no-legend; sudo -n bash arasul/scripts/security/ssh-umzug.sh hoert | sed "s/^/hoert /"')"
echo "$regeln"
pruefe "die Firewall ist an, mit 2222 und ohne 22" \
  "$(ja [ "$(grep -c 'Status: active' <<<"$regeln")$(grep -cE '^2222/tcp +LIMIT' <<<"$regeln")$(grep -cE '^22/tcp' <<<"$regeln")" = 110 ])"
pruefe "fail2ban wacht ueber 2222" "$(ja [ "$(grep -c 'Status for the jail: sshd' <<<"$regeln")$(grep -cx 'port = 2222' <<<"$regeln")" = 11 ])"
pruefe "SSH hoert nur noch auf 2222" "$(ja [ "$(grep '^hoert' <<<"$regeln" | tr '\n' ' ')" = 'hoert 2222 ' ])"
pruefe "der Timer hat sich weggeraeumt" "$(ja [ "$(grep -c 'arasul-ssh-umzug' <<<"$regeln")" = 0 ])"
[ "$rot" -eq 0 ] || ende

# --- 5. Neustart --------------------------------------------------------------------------------
abschnitt "5. Nach einem Neustart"
neu 'sudo -n systemctl reboot' || true
VM_SSH_PORT=2222 vm_warten kunde "$kennung" || ende
sleep 35 # das Warten hat angeklopft, und ufw weist nach sechs Verbindungen in 30 s ab
pruefe "arasul kommt ueber 2222 herein" "$(ja neu true)"
pruefe "22 ist zu" "$(nicht "$(ja offen 22)")"
pruefe "die Firewall ist an" "$(ja neu 'grep -q "Status: active" <<<"$(sudo -n ufw status)"')"
ende
