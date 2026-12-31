#!/bin/bash
# =============================================================================
# Ein gemieteter Server, von aussen geprueft (J69, 31.12.2026)
# =============================================================================
# Laeuft in der CI (Job "Mietserver") auf einem Laeufer mit KVM und stellt das
# nach, was ein Anbieter vermietet: Ubuntu, 2 Kerne, 4 GB ohne Auslagerung, eine
# oeffentliche Adresse direkt an der Netzwerkkarte, nur `root` mit SSH-Schluessel.
# Der Laeufer ist die zweite Adresse: er steht im selben Netz und klopft an.
#
#   1. Ohne IPv6 im Kern. `./install.sh` als root nennt, was fehlt (auch einen
#      belegten Port), und aendert nichts.
#   2. `--benutzer-anlegen` legt den Benutzer mit UID 1000 an, zieht um und macht
#      dort weiter; die SSH-Schluessel gelten fuer ihn.
#   3. Die ganze Abnahme ohne lokale KI (`ohne-ki-abnahme.sh`), als dieser Benutzer.
#   4. Von aussen: alles ausser SSH ist zu. Kein Prozess fiel dem Speicher zum Opfer.
#   5. Mit IPv6 und WireGuard neu gestartet, das Netz kommt erst NACH Docker:
#      Arasul antwortet im privaten Netz, oeffentlich ist ueber IPv4 und IPv6
#      weiter alles zu. Danach ein zweiter Neustart.
#   6. Oeffentlich geht nicht, solange ein Startpasswort gilt. Danach geht es, und
#      dieselbe Portpruefung sieht die Ports ueber beide Wege offen (Gegenprobe).
#      Zurueck auf privat: wieder zu. Mit Firewall: das private Netz geht weiter.
#
# Die Adressen sind die Dokumentationsbereiche 203.0.113.0/24 und 2001:db8::/32:
# es gibt sie im Internet nicht, und fuer Arasul gelten sie als oeffentlich.
#
# Aufruf, als root auf einem WEGWERF-Rechner:
#   mietserver-vm.sh <artefakt.tar.gz> <tests/probe-arten>
# =============================================================================
set -uo pipefail
ARTEFAKT="$(realpath "${1:?Artefakt fehlt}")"
PROBE_APP="$(realpath "${2:?Pfad zu tests/probe-arten fehlt}")"
[ "$(id -u)" -eq 0 ] || { echo "Das braucht root." >&2; exit 2; }
[ -e /dev/kvm ] || { echo "Dieser Laeufer hat kein KVM." >&2; exit 2; }

V4=203.0.113.10; V6=2001:db8:69::10; WG=10.99.0.1
T="$(mktemp -d)"
QEMU_PID=''
rot=0
pruefe() {
  if [ "$2" = ja ]; then printf 'gruen  %s%s\n' "$1" "${3:+  ($3)}"
  else rot=$((rot + 1)); printf 'ROT    %s%s\n' "$1" "${3:+  ($3)}"; fi
}
ja() { if "$@" >/dev/null 2>&1; then echo ja; else echo nein; fi; }
nicht() { if [ "$1" = ja ]; then echo nein; else echo ja; fi; }
abschnitt() { printf '\n== %s ==\n' "$1"; }
aufraeumen() {
  if [ -n "$QEMU_PID" ]; then kill "$QEMU_PID" 2>/dev/null; fi
  ip link del wgprobe 2>/dev/null; ip link del mietnetz 2>/dev/null; ip link del mietkarte 2>/dev/null
  rm -rf "$T"
}
trap aufraeumen EXIT
ende() {
  if [ "$rot" -ne 0 ]; then
    echo; echo "--- Container und Protokolle in der VM"
    als_root 'docker ps -a; free -m; df -h /; journalctl -k --no-pager | grep -iE "out of memory|oom" | tail -20
      for c in $(docker ps -aq); do echo "--- $(docker inspect -f {{.Name}} $c)"; docker logs --tail 40 $c 2>&1; done
      journalctl --no-pager -n 60 -u arasul-platform -u docker-watchdog' 2>&1 | tail -500
    echo "Mietserver: ROT, ${rot} Pruefung(en)."; exit 1
  fi
  echo; echo "Mietserver: GRUEN"; exit 0
}

ssh-keygen -q -t ed25519 -N '' -f "$T/schluessel"
SSH=(ssh -i "$T/schluessel" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR
  -o ConnectTimeout=5 -o ServerAliveInterval=15 -o ServerAliveCountMax=8)
als_root() { "${SSH[@]}" "root@$V4" "$@" </dev/null; }
als_kunde() { "${SSH[@]}" "arasul@$V4" "$@" </dev/null; }
warte_auf_ssh() { # wartet auf eine VM, die nach dem Neustart eine andere Kennung hat
  local alt="${1:-}" neu frist=$((SECONDS + 300))
  while [ "$SECONDS" -lt "$frist" ]; do
    neu="$(als_root cat /proc/sys/kernel/random/boot_id 2>/dev/null)"
    if [ -n "$neu" ] && [ "$neu" != "$alt" ]; then return 0; fi
    sleep 3
  done
  echo "Die VM antwortet nicht:"; tail -60 "$T/konsole"; rot=$((rot + 1)); return 1
}
neustart() {
  local kennung; kennung="$(als_root cat /proc/sys/kernel/random/boot_id)"
  als_root 'systemctl reboot' || true
  warte_auf_ssh "$kennung" || ende
}

# --- Der Server --------------------------------------------------------------------
abschnitt "Der Server: 2 Kerne, 4 GB, $V4 und $V6"
ip link add mietnetz type bridge
ip addr add 203.0.113.1/24 dev mietnetz
ip -6 addr add 2001:db8:69::1/64 dev mietnetz nodad
ip tuntap add mietkarte mode tap
ip link set mietkarte master mietnetz up; ip link set mietnetz up
sysctl -qw net.ipv4.ip_forward=1
iptables -I FORWARD -i mietnetz -j ACCEPT; iptables -I FORWARD -o mietnetz -j ACCEPT
iptables -t nat -A POSTROUTING -s 203.0.113.0/24 ! -d 203.0.113.0/24 -j MASQUERADE

QUELLE=https://cloud-images.ubuntu.com/releases/noble/release
BILD=ubuntu-24.04-server-cloudimg-amd64.img
curl -fsSL --retry 3 -o "$T/$BILD" "$QUELLE/$BILD" && curl -fsSL --retry 3 -o "$T/summen" "$QUELLE/SHA256SUMS"
(cd "$T" && grep -F "$BILD" summen | sha256sum -c -) || { echo "Das Abbild von Ubuntu stimmt nicht."; exit 1; }
qemu-img create -q -f qcow2 -b "$T/$BILD" -F qcow2 "$T/platte.qcow2" 60G

cat > "$T/user-data" <<YAML
#cloud-config
hostname: mietserver
disable_root: false
users:
  - name: root
    ssh_authorized_keys: ["$(cat "$T/schluessel.pub")"]
package_update: true
packages: [docker.io, docker-compose-v2, nodejs, wireguard-tools]
write_files:
  - path: /etc/default/grub.d/99-ohne-ipv6.cfg
    content: 'GRUB_CMDLINE_LINUX="\$GRUB_CMDLINE_LINUX ipv6.disable=1"'
runcmd: [[update-grub]]
YAML
cat > "$T/network-config" <<YAML
version: 2
ethernets:
  karte:
    match: {name: "en*"}
    addresses: [$V4/24, "$V6/64"]
    routes: [{to: default, via: 203.0.113.1}]
    nameservers: {addresses: [1.1.1.1, 8.8.8.8]}
YAML
printf 'instance-id: mietserver\n' > "$T/meta-data"
cloud-localds --network-config="$T/network-config" "$T/saat.img" "$T/user-data" "$T/meta-data"
qemu-system-x86_64 -enable-kvm -cpu host -smp 2 -m 4096 -display none -serial "file:$T/konsole" \
  -drive "file=$T/platte.qcow2,if=virtio,discard=unmap" -drive "file=$T/saat.img,if=virtio,format=raw" \
  -netdev tap,id=n,ifname=mietkarte,script=no,downscript=no -device virtio-net-pci,netdev=n &
QEMU_PID=$!
warte_auf_ssh || ende
als_root 'cloud-init status --wait' || true
pruefe "Docker ist installiert" "$(ja als_root docker compose version)"
neustart
als_root 'uname -r; nproc; free -m; df -h /; docker --version; docker compose version'

# --- 1. Vorabpruefung ------------------------------------------------------------------
abschnitt "1. Als root, ohne IPv6: sagen, was fehlt, und nichts aendern"
pruefe "der Kern hat kein IPv6" "$(ja als_root '! test -e /proc/net/if_inet6')"
pruefe "kein Benutzer mit UID 1000" "$(ja als_root '! getent passwd 1000')"
als_root 'mkdir -p /root/arasul' && "${SSH[@]}" "root@$V4" 'tar xz -C /root/arasul --strip-components=1' < "$ARTEFAKT"
tar cz -C "$(dirname "$PROBE_APP")" "$(basename "$PROBE_APP")" | "${SSH[@]}" "root@$V4" 'tar xz -C /srv'
stand='(cd / && find etc home root srv -xdev -type f ! -path "root/.cache/*" -exec cksum {} + | sort | cksum); docker ps -aq | wc -l; docker images -q | wc -l; docker volume ls -q | wc -l'
als_root 'systemd-run -q --unit=belegt python3 -m http.server 443 --directory /var/empty 2>/dev/null || systemd-run -q --unit=belegt python3 -m http.server 443; sleep 2'
vor="$(als_root "$stand")"
aus="$(als_root 'cd /root/arasul && ./install.sh --ohne-lokale-ki' 2>&1)"; rc=$?
echo "$aus"
pruefe "bricht ab" "$(ja [ "$rc" -ne 0 ])" "Rueckgabe $rc"
pruefe "nennt den belegten Port" "$(ja grep -q 'Port 443 ist schon belegt' <<<"$aus")"
pruefe "nennt den Benutzer und die Abhilfe" "$(ja grep -q -- '--benutzer-anlegen' <<<"$aus")"
pruefe "hat nichts geaendert" "$(ja [ "$vor" = "$(als_root "$stand")" ])"
als_root 'systemctl stop belegt'

# --- 2. Der Benutzer ----------------------------------------------------------------------
abschnitt "2. --benutzer-anlegen"
# Ein zu kurzes Passwort haelt den Lauf NACH dem Umzug an, vor der `.env`: die
# Installation selbst faehrt gleich die Abnahme.
aus="$(als_root 'cd /root/arasul && ./install.sh --ohne-lokale-ki --benutzer-anlegen --passwort kurz' 2>&1)"
echo "$aus"
pruefe "der Benutzer arasul hat UID 1000" "$(ja [ "$(als_root 'id -u arasul')" = 1000 ])"
pruefe "root's SSH-Schluessel gilt fuer ihn" "$(ja als_kunde true)"
pruefe "er darf Docker und sudo" "$(ja als_kunde 'docker info && sudo -n true')"
pruefe "der Installer lief dort weiter" "$(ja [ "$(grep -c 'Rechner in Ordnung' <<<"$aus")" = 2 ])"
pruefe "Arasul liegt in seinem Heimatordner, ohne .env" "$(ja als_kunde 'test -x arasul/install.sh && test ! -e arasul/.env')"
[ "$rot" -eq 0 ] || ende

# --- 3. Die Abnahme ------------------------------------------------------------------------
abschnitt "3. ohne-ki-abnahme.sh, 4 GB und ohne IPv6"
start=$SECONDS
als_kunde 'cd arasul && PROBE_APP=/srv/probe-arten bash scripts/test/ohne-ki-abnahme.sh'
rc=$?
pruefe "die Abnahme ohne lokale KI ist gruen" "$(ja [ "$rc" -eq 0 ])" "Rueckgabe $rc, $(((SECONDS - start) / 60)) Minuten"
als_root 'free -m; df -h /'
opfer="$(als_root 'journalctl -k --no-pager | grep -ciE "out of memory|oom-kill"')"
pruefe "kein Prozess fiel dem Speicher zum Opfer" "$(ja [ "$opfer" = 0 ])" "$opfer"
wert() { als_kunde "sed -n 's/^$1=//p' arasul/.env"; }
pruefe "die .env: Zugang privat, noch zu, Proxy ohne IPv6" \
  "$(ja [ "$(wert ARASUL_ZUGANG) $(wert ARASUL_BIND_ADRESSE) $(wert DOCKER_PROXY_DISABLE_IPV6)" = 'privat 127.0.0.1 1' ])"
[ "$rc" -eq 0 ] || ende

# --- 4. Von aussen ----------------------------------------------------------------------------
PORTS='80 443 2375 3001 5432 8080 8443 9100 9102 11434'
offene() { # <adresse> -> offene Ports von der Liste
  local p aus=''
  for p in $PORTS; do if nc -z -w 3 "$1" "$p" 2>/dev/null; then aus="$aus $p"; fi; done
  echo "$aus"
}
abschnitt "4. Portpruefung von 203.0.113.1"
pruefe "SSH ist von aussen offen (die Pruefung sieht etwas)" "$(ja nc -z -w 3 "$V4" 22)"
o="$(offene "$V4")"; pruefe "IPv4: von Arasul ist nichts offen" "$(ja [ -z "$o" ])" "$o"

# --- 5. Das private Netz -------------------------------------------------------------------------
abschnitt "5. IPv6 an, WireGuard kommt erst nach Docker"
hier="$(wg genkey)"; dort="$(wg genkey)"
"${SSH[@]}" "root@$V4" 'umask 077; cat > /etc/wireguard/wg0.conf' <<WG
[Interface]
Address = $WG/24
PrivateKey = $dort
ListenPort = 51820
[Peer]
PublicKey = $(wg pubkey <<<"$hier")
AllowedIPs = 10.99.0.2/32
WG
als_root 'mkdir -p /etc/systemd/system/wg-quick@wg0.service.d
  printf "[Unit]\nAfter=docker.service\n[Service]\nExecStartPre=/bin/sleep 40\n" > /etc/systemd/system/wg-quick@wg0.service.d/spaet.conf
  systemctl enable wg-quick@wg0; rm /etc/default/grub.d/99-ohne-ipv6.cfg; update-grub' 2>&1 | tail -2
ip link add wgprobe type wireguard
wg set wgprobe private-key <(echo "$hier") peer "$(wg pubkey <<<"$dort")" allowed-ips "$WG/32" endpoint "$V4:51820" persistent-keepalive 5
ip addr add 10.99.0.2/24 dev wgprobe; ip link set wgprobe up
antwortet() { # <adresse> <frist>: wartet auf die Oberflaeche samt Backend
  local frist=$((SECONDS + $2))
  while [ "$SECONDS" -lt "$frist" ]; do
    if curl -skf --max-time 5 -o /dev/null "https://$1/api/health"; then echo ja; return; fi
    sleep 5
  done
  echo nein
}
nur_privat() { # <wann>
  pruefe "$1: im privaten Netz antwortet Arasul" "$(antwortet "$WG" 420)"
  pruefe "$1: SSH antwortet ueber IPv4 und IPv6 (die Pruefung sieht etwas)" "$(ja nc -z -w 3 "$V4" 22)$(nc -z -w 3 "$V6" 22 || echo -v6)"
  o="$(offene "$V4")"; pruefe "$1: oeffentlich ueber IPv4 ist nichts offen" "$(ja [ -z "$o" ])" "$o"
  o="$(offene "$V6")"; pruefe "$1: oeffentlich ueber IPv6 ist nichts offen" "$(ja [ -z "$o" ])" "$o"
}
neustart
nur_privat "Netz neu"
[ "$rot" -eq 0 ] || ende
pruefe "das Zertifikat nennt die private Adresse" "$(ja grep -q 'does match' <<<"$(openssl s_client -connect "$WG:443" </dev/null 2>/dev/null | openssl x509 -noout -checkip "$WG")")"
neustart
nur_privat "nach dem Neustart"
[ "$rot" -eq 0 ] || ende
als_kunde 'cd arasul && ./arasul zugang'

# --- 6. Ausdruecklich oeffentlich -------------------------------------------------------------------
abschnitt "6. Oeffentlich nur ausdruecklich und nie mit Startpasswort"
aus="$(als_kunde 'cd arasul && ./arasul zugang oeffentlich' 2>&1)"; rc=$?
echo "$aus"
pruefe "abgelehnt, solange ein Startpasswort gilt" "$(ja [ "$rc" -ne 0 ])"
o="$(offene "$V4")$(offene "$V6")"; pruefe "und nichts ist offen" "$(ja [ -z "$o" ])" "$o"
als_kunde 'cd arasul && docker exec postgres-db psql -U arasul -d arasul_db -tA -c "SELECT username FROM admin_users WHERE passwort_vom_admin" \
  | while read -r wer; do printf "Eigenes%sPasswort\n" "$RANDOM" | ./arasul reset-password "$wer"; done' | grep -i zurueckgesetzt
als_kunde 'cd arasul && ./arasul zugang oeffentlich arasul.example.org'
pruefe "danach geht es: IPv4" "$(antwortet "$V4" 240)"
pruefe "danach geht es: IPv6" "$(antwortet "[$V6]" 60)"
anmeldung() { # <origin>: ein falsches Passwort ist 401, ein fremder Ursprung 403
  curl -sk --max-time 10 -o /dev/null -w '%{http_code}' -H "Origin: $1" -H 'Content-Type: application/json' \
    -d '{"username":"niemand","password":"falsch-Falsch-1"}' "https://$V4/api/auth/login"
}
antwort="$(anmeldung "https://$V4") $(anmeldung "https://[$V6]") $(anmeldung https://arasul.example.org) $(anmeldung https://fremd.example.org)"
pruefe "anmelden geht unter beiden Adressen und dem Namen, sonst nicht" "$(ja [ "$antwort" = '401 401 401 403' ])" "$antwort"
[ "$rot" -eq 0 ] || ende
echo "offen: IPv4$(offene "$V4"), IPv6$(offene "$V6")"
als_kunde 'cd arasul && ./arasul zugang privat'
nur_privat "zurueck auf privat"
als_kunde 'cd arasul && sudo -n bash scripts/security/setup-firewall.sh --ssh-port 22 --privat '"$WG" | tail -25
nur_privat "mit Firewall"
ende
