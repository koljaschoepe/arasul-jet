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
#   7. Zwei Anschluesse ueber IPv6 zaehlen getrennt: wer an dem einen Passwoerter
#      raet, sperrt den anderen nicht. Gegenprobe ohne das Netz mit IPv6 (J71).
#   8. Eine eigene Domain gegen einen ACME-Testserver (Pebble, auf dem Laeufer):
#      geprueftes Zertifikat auf 443 und 8443, fuer alle anderen Namen weiter das
#      des Geraets. Ein Administrator kommt nur bis zum zweiten Faktor und danach
#      ueberall hin; Terminal und Ersteinrichtung sind zu.
#   9. Zurueck auf privat: wieder zu, ohne Domain. Mit Firewall: das private Netz
#      geht weiter.
#
# Die Adressen sind die Dokumentationsbereiche 203.0.113.0/24 und 2001:db8::/32:
# es gibt sie im Internet nicht, und fuer Arasul gelten sie als oeffentlich.
#
# Aufruf, als root auf einem WEGWERF-Rechner:
#   mietserver-vm.sh <artefakt.tar.gz> <tests/probe-arten> [ordner mit fertigen images]
# Mit dem dritten Wert liegen die Images auf http://203.0.113.1:8099, und das
# Artefakt muss diese Quelle nennen; ohne ihn baut der Server selbst (J70).
# =============================================================================
set -uo pipefail
ARTEFAKT="$(realpath "${1:?Artefakt fehlt}")"
PROBE_APP="$(realpath "${2:?Pfad zu tests/probe-arten fehlt}")"
IMAGES="${3:+$(realpath "$3")}"
WEB_PID=''; ACME_PIDS=''
WG=10.99.0.1
# Docker, wie es heute jeder bekommt: get.docker.com liefert Compose 5 (J72).
VM_CLOUD="$(cat <<'YAML'
packages: [nodejs, wireguard-tools]
write_files:
  - path: /etc/default/grub.d/99-ohne-ipv6.cfg
    content: 'GRUB_CMDLINE_LINUX="$GRUB_CMDLINE_LINUX ipv6.disable=1"'
runcmd:
  - [update-grub]
  - [sh, -c, 'curl -fsSL https://get.docker.com | sh']
YAML
)"
# shellcheck source=scripts/test/vm.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/vm.sh"
aufraeumen() { [ -z "$WEB_PID" ] || kill "$WEB_PID" 2>/dev/null; [ -z "$ACME_PIDS" ] || kill $ACME_PIDS 2>/dev/null; ip link del wgprobe 2>/dev/null; vm_aufraeumen; }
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

neustart() {
  local kennung; kennung="$(als_root cat /proc/sys/kernel/random/boot_id)"
  als_root 'systemctl reboot' || true
  vm_warten root "$kennung" || ende
}

# --- Der Server --------------------------------------------------------------------
abschnitt "Der Server: 2 Kerne, 4 GB, $V4 und $V6"
vm_starten || ende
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
# Ein zu kurzes Passwort haelt den Lauf an, bevor etwas geaendert ist (J89).
aus="$(als_root 'cd /root/arasul && ./install.sh --ohne-lokale-ki --benutzer-anlegen --passwort kurz' 2>&1)"; rc=$?
echo "$aus"
pruefe "ein zu kurzes Startpasswort: der Grund steht da, es gibt noch keinen Benutzer" \
  "$(ja [ "$rc $(grep -c 'Mindestens 8 Zeichen' <<<"$aus") $(als_root 'id -u arasul 2>/dev/null || echo keiner')" = '1 1 keiner' ])" "Rueckgabe $rc"
# Ein Ordner an der Stelle von `.env.tmp` haelt den Lauf NACH dem Umzug an, vor der
# `.env`: die Installation selbst faehrt gleich die Abnahme.
als_root 'mkdir /root/arasul/.env.tmp'
aus="$(als_root 'cd /root/arasul && ./install.sh --ohne-lokale-ki --benutzer-anlegen' 2>&1)"
als_root 'rmdir /root/arasul/.env.tmp /home/arasul/arasul/.env.tmp'
echo "$aus"
pruefe "der Benutzer arasul hat UID 1000" "$(ja [ "$(als_root 'id -u arasul')" = 1000 ])"
pruefe "root's SSH-Schluessel gilt fuer ihn" "$(ja als_kunde true)"
pruefe "er darf Docker und sudo" "$(ja als_kunde 'docker info && sudo -n true')"
pruefe "der Installer lief dort weiter" "$(ja [ "$(grep -c 'Rechner in Ordnung' <<<"$aus")" = 2 ])"
pruefe "Arasul liegt in seinem Heimatordner, ohne .env" "$(ja als_kunde 'test -x arasul/install.sh && test ! -e arasul/.env')"
pruefe "und der unerwartete Abbruch nennt Schritt und Stelle" \
  "$(ja grep -qE 'Abgebrochen im Schritt "\.env schreiben" \(interactive_setup\.sh, Zeile [0-9]+' <<<"$aus")"
[ "$rot" -eq 0 ] || ende

# --- 3. Die Abnahme ------------------------------------------------------------------------
abschnitt "3. ohne-ki-abnahme.sh, 4 GB und ohne IPv6"
if [ -n "$IMAGES" ]; then
  (cd "$IMAGES" && exec python3 -m http.server 8099 --bind 203.0.113.1) >/dev/null 2>&1 &
  WEB_PID=$!
  sleep 2
  pruefe "der Server erreicht die fertigen Images" "$(ja als_kunde 'curl -fsS -o /dev/null http://203.0.113.1:8099/')"
fi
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
pruefe "das Startpasswort liegt auch im Docker-Secret nicht mehr" "$(ja als_kunde 'test -e arasul/config/secrets/admin_password && test ! -s arasul/config/secrets/admin_password')"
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
# Eine von Hand genannte private Adresse, die kein VPN ist: von selbst faende
# Arasul sie nicht. In Abschnitt 9 muss `zugang privat` zu ihr zurueckfinden (J78).
HAND=10.77.0.1
als_root "ip link add probe0 type dummy; ip addr add $HAND/24 dev probe0; ip link set probe0 up"
als_kunde "cd arasul && ./arasul zugang privat $HAND"
pruefe "privat auf einer von Hand genannten Adresse" "$(ja [ "$(wert ARASUL_BIND_ADRESSE)" = "$HAND" ])"
personen() { als_kunde 'cd arasul && ./arasul zugang pruefen --json' | jq -c "$1"; }
als_kunde 'cd arasul && ./arasul zugang pruefen'
aus="$(personen '[(.startpasswort | index("admin") != null), .oeffentlich_moeglich]')"
pruefe "zugang pruefen nennt vorher, wer noch ein Startpasswort hat" "$(ja [ "$aus" = '[true,false]' ])" "$aus"
aus="$(als_kunde 'cd arasul && ./arasul zugang oeffentlich' 2>&1)"; rc=$?
echo "$aus"
pruefe "abgelehnt, solange ein Startpasswort gilt" "$(ja [ "$rc" -ne 0 ])"
o="$(offene "$V4")$(offene "$V6")"; pruefe "und nichts ist offen" "$(ja [ -z "$o" ])" "$o"
als_kunde 'cd arasul && docker exec postgres-db psql -U arasul -d arasul_db -tA -c "SELECT username FROM admin_users WHERE passwort_vom_admin" \
  | while read -r wer; do printf "Eigenes%sPasswort\n" "$RANDOM" | ./arasul reset-password "$wer"; done' | grep -i zurueckgesetzt
aus="$(personen '[.startpasswort, (.ohne_zweiten_faktor | index("admin") != null), .oeffentlich_moeglich]')"
pruefe "danach niemand mehr, aber admin ohne zweiten Faktor" "$(ja [ "$aus" = '[[],true,true]' ])" "$aus"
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

# --- 7. Zwei Anschluesse ueber IPv6 -------------------------------------------------------------------
abschnitt "7. Wer ueber IPv6 kommt, zaehlt fuer sich"
A6=2001:db8:69::1; B6=2001:db8:70::1
ip -6 addr add "$B6/64" dev mietnetz nodad
als_root "ip -6 route add 2001:db8:70::/64 via $A6"
PW="Mietserver-$(openssl rand -hex 8)"
neues_passwort() { # hebt auch jede Sperre des Kontos auf
  "${SSH[@]}" "arasul@$V4" 'cd arasul && ./arasul reset-password admin' <<<"$PW" | grep -i zurueckgesetzt
}
von() { # <quelle> <passwort> -> Status der Anmeldung als admin
  curl -sk --interface "$1" --max-time 15 -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' \
    -d "{\"username\":\"admin\",\"password\":\"$2\"}" "https://[$V6]/api/auth/login"
}
adressen() { als_kunde "docker exec postgres-db psql -U arasul -d arasul_db -tAc \"SELECT string_agg(DISTINCT host(ip_address), ' ') FROM (SELECT ip_address FROM login_attempts ORDER BY id DESC LIMIT $1) x\""; }
raten() { # A raet sechsmal; dann mit dem richtigen Passwort A und B
  local i aus=''
  for i in 1 2 3 4 5 6; do aus="$aus$(von "$A6" "falsch-Falsch-$i") "; done
  echo "$aus| A richtig: $(von "$A6" "$PW") | B richtig: $(von "$B6" "$PW")"
}
neues_passwort
aus="$(raten)"
pruefe "A ist gesperrt, B kommt herein" "$(ja grep -qE '^401 .*A richtig: 4[0-9]{2} \| B richtig: 200$' <<<"$aus")" "$aus"
aus="$(adressen 2)"
pruefe "Arasul sieht die echten Adressen" "$(ja grep -q "$B6" <<<"$aus")" "$aus"
neues_passwort
als_kunde 'cd arasul && ARASUL_EINGANG=standard docker compose up -d --no-deps reverse-proxy' 2>&1 | tail -2
pruefe "Gegenprobe steht: IPv6 ohne eigenes Netz" "$(antwortet "[$V6]" 120)"
aus="$(raten)"
pruefe "Gegenprobe: ohne das Netz sperrt A auch B aus" "$(ja grep -qE '^401 .*B richtig: 4[0-9]{2}$' <<<"$aus")" "$aus"
aus="$(adressen 2)"
pruefe "Gegenprobe: eine Adresse fuer alle" "$(nicht "$(ja grep -q 2001:db8 <<<"$aus")")" "$aus"
als_kunde 'cd arasul && ./arasul zugang oeffentlich' 2>&1 | tail -5
neues_passwort
pruefe "wieder mit IPv6" "$(antwortet "[$V6]" 120)"
[ "$rot" -eq 0 ] || ende

# --- 8. Eigene Domain -----------------------------------------------------------------------------------
abschnitt "8. Eigene Domain gegen einen ACME-Testserver"
D=arasul.example.org
PEBBLE=https://github.com/letsencrypt/pebble/releases/download/v2.10.3
mkdir "$T/acme"
(cd "$T/acme" && curl -fsSL --retry 3 -O "$PEBBLE/pebble-linux-amd64.tar.gz" -O "$PEBBLE/pebble-challtestsrv-linux-amd64.tar.gz" &&
  sha256sum -c - <<'SUMMEN' && for f in *.tar.gz; do tar xzf "$f"; done
7e33cf3e426b67e9e647c44e8cc91683caa8ab331f7a99e5e27fcee291c4c7e2  pebble-linux-amd64.tar.gz
00b2c5ef525cd8ad56cda898a7cac6169a10b0fd3f2a7456fe0cec92e7b36cb6  pebble-challtestsrv-linux-amd64.tar.gz
SUMMEN
  openssl req -x509 -newkey rsa:2048 -nodes -days 30 -keyout ca.key -out ca.crt -subj '/CN=Probe' &&
  openssl req -newkey rsa:2048 -nodes -keyout k.pem -out r.csr -subj '/CN=pebble' &&
  openssl x509 -req -in r.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 30 -out c.pem -extfile <(echo 'subjectAltName=IP:203.0.113.1')) 2>"$T/acme/vorbereitung.log"
pruefe "der ACME-Testserver ist da, Pruefsumme stimmt" "$(ja test -s "$T/acme/c.pem")" "$(tail -1 "$T/acme/vorbereitung.log")"
echo '{"pebble":{"listenAddress":"203.0.113.1:14000","managementListenAddress":"203.0.113.1:15000","certificate":"c.pem","privateKey":"k.pem","httpPort":80,"tlsPort":443,"ocspResponderURL":"","externalAccountBindingRequired":false}}' > "$T/acme/p.json"
# Nur in der VM: der Aussteller ist der Testserver, und Traefik vertraut ihm.
"${SSH[@]}" "arasul@$V4" 'cat > arasul/config/traefik/certs/probe-aussteller.crt' < "$T/acme/ca.crt"
als_kunde "cd arasul && sed -i 's#https://acme-v02.api.letsencrypt.org/directory#https://203.0.113.1:14000/dir#' config/traefik/traefik.yml
  printf 'services:\n  reverse-proxy:\n    environment:\n      LEGO_CA_CERTIFICATES: /etc/traefik/certs/probe-aussteller.crt\n' > docker-compose.override.yml"
zeigt() { # <port> <name|leer>: wer das gezeigte Zertifikat ausgestellt hat
  openssl s_client -connect "$V4:$1" ${2:+-servername "$2"} </dev/null 2>/dev/null | openssl x509 -noout -issuer 2>/dev/null
}
geraet="$(zeigt 443 '')"; echo "Zertifikat des Geraets: $geraet"
als_kunde "cd arasul && ./arasul domain $D"; rc=$?
pruefe "ohne DNS-Eintrag: abgelehnt" "$(ja [ "$rc" -ne 0 ])"
als_root "printf '$V4 $D\n$V6 $D\n' >> /etc/hosts"
als_kunde "cd arasul && DOMAIN_WARTEN=15 ./arasul domain $D"; rc=$?
pruefe "der Aussteller antwortet nicht: Fehler, und es bleibt ohne Domain" "$(ja [ "$rc $(wert ARASUL_DOMAIN)" = '1 ' ])" "$rc $(wert ARASUL_DOMAIN)"
pruefe "  Arasul antwortet weiter" "$(antwortet "$V4" 120)"
chall="$(find "$T/acme" -name pebble-challtestsrv -type f)"; pebble="$(find "$T/acme" -name pebble -type f)"; chmod +x "$chall" "$pebble"
"$chall" -defaultIPv4 "$V4" -defaultIPv6 '' -http01 '' -https01 '' -tlsalpn01 '' -doh '' >"$T/acme/dns.log" 2>&1 & ACME_PIDS="$!"
(cd "$T/acme" && PEBBLE_VA_NOSLEEP=1 PEBBLE_WFE_NONCEREJECT=0 exec "$pebble" -config p.json -dnsserver 127.0.0.1:8053) >"$T/acme/pebble.log" 2>&1 & ACME_PIDS="$ACME_PIDS $!"
sleep 2
als_kunde "cd arasul && ./arasul domain $D"; rc=$?
pruefe "./arasul domain $D" "$(ja [ "$rc" -eq 0 ])" "Rueckgabe $rc"
[ "$rc" -eq 0 ] || tail -30 "$T/acme/pebble.log"
# Ohne Warten: Erfolg meldet der Befehl erst, wenn Arasul antwortet (J78).
pruefe "  Arasul antwortet sofort danach" "$(ja curl -skf --max-time 10 -o /dev/null --resolve "$D:443:$V4" "https://$D/api/health")"
curl -fsS --cacert "$T/acme/ca.crt" -o "$T/acme/wurzel.pem" https://203.0.113.1:15000/roots/0
# Ab hier ohne -k: nur ein gueltiges Zertifikat fuer den Namen kommt durch.
unter() { curl -s --cacert "$T/acme/wurzel.pem" --resolve "$D:443:$V4" --resolve "$D:8443:$V4" --max-time 20 -H "Origin: https://$D" "$@"; }
pruefe "gueltig auf 443" "$(ja unter -f -o /dev/null "https://$D/api/health")"
pruefe "gueltig auf 8443" "$(ja unter -o /dev/null "https://$D:8443/")"
pruefe "unter Adresse und Netzname weiter das Geraet" "$(ja [ "$(zeigt 443 '')|$(zeigt 443 arasul)|$(zeigt 8443 arasul)" = "$geraet|$geraet|$geraet" ])"

code() { unter -o /dev/null -w '%{http_code}' "$@"; }
TOK="$(unter -H 'Content-Type: application/json' -d "{\"username\":\"admin\",\"password\":\"$PW\"}" "https://$D/api/auth/login" | jq -r '.token // empty')"
pruefe "ein Administrator ohne zweiten Faktor kommt herein" "$(ja [ -n "$TOK" ])"
mit() { unter -H "Authorization: Bearer $TOK" -H 'Content-Type: application/json' "$@"; }
aus="$(mit "https://$D/api/ausweise" | jq -r '.error.code // .code // "offen"')"
pruefe "  und nur bis zur Einrichtung" "$(ja [ "$aus" = ZWEITER_FAKTOR_PFLICHT ])" "$aus"
geheimnis="$(mit -d "{\"passwort\":\"$PW\"}" "https://$D/api/auth/zweiter-faktor/einrichten" | jq -r '.data.geheimnis // empty')"
einmal="$(python3 - "$geheimnis" <<'PY'
import base64, hashlib, hmac, struct, sys, time
g = sys.argv[1].replace(' ', '')
h = hmac.new(base64.b32decode(g + '=' * (-len(g) % 8)), struct.pack('>Q', int(time.time()) // 30), hashlib.sha1).digest()
o = h[-1] & 15
print('%06d' % ((struct.unpack('>I', h[o:o + 4])[0] & 0x7fffffff) % 10**6))
PY
)"
aus="$(mit -d "{\"einmalcode\":\"$einmal\"}" "https://$D/api/auth/zweiter-faktor/aktivieren" | jq -r '.data.codes | length')"
pruefe "  er richtet ihn ein" "$(ja [ "${aus:-0}" -gt 0 ])" "$aus Codes"
aus="$(mit -o /dev/null -w '%{http_code}' "https://$D/api/ausweise")"
pruefe "  und danach ist alles offen" "$(ja [ "$aus" = 200 ])" "$aus"
aus="$(unter -H 'Content-Type: application/json' -d '{"username":"fremd","password":"Fremd-Fremd-123"}' "https://$D/api/auth/setup" | jq -r '.error.code // .code // "offen"')"
pruefe "die Ersteinrichtung ist zu" "$(ja [ "$aus" = EINRICHTUNG_GESPERRT ])" "$aus"
aus="$(mit "https://$D/api/terminal" | jq -c '.data // .')"
pruefe "das Terminal ist aus" "$(ja [ "$(jq -r '.an // .aktiv // false' <<<"$aus")" = false ])" "$aus"

nummer() { openssl s_client -connect "$V4:443" -servername "$D" </dev/null 2>/dev/null | openssl x509 -noout -serial 2>/dev/null; }
erstes="$(nummer)"
als_kunde 'cd arasul && ./arasul domain aus'
pruefe "  Arasul antwortet" "$(antwortet "$V4" 120)"
aus="$(zeigt 443 "$D")|$(wert ARASUL_DOMAIN)"
pruefe "domain aus: wieder ueberall das Geraet" "$(ja [ "$aus" = "$geraet|" ])" "$aus"
als_kunde "cd arasul && ./arasul domain $D" >/dev/null 2>&1; rc=$?
pruefe "domain wieder an" "$(ja [ "$rc $(wert ARASUL_DOMAIN)" = "0 $D" ])"
pruefe "  mit demselben Zertifikat, ohne ein neues zu holen" "$(ja [ "$(nummer)" = "$erstes" ])" "$erstes"
[ "$rot" -eq 0 ] || ende

# --- 9. Zurueck ------------------------------------------------------------------------------------------
abschnitt "9. Zurueck auf privat"
als_kunde 'cd arasul && ./arasul zugang privat'
pruefe "die von Hand genannte Adresse gilt wieder" "$(ja [ "$(wert ARASUL_BIND_ADRESSE)" = "$HAND" ])" "$(wert ARASUL_BIND_ADRESSE)"
als_kunde 'cd arasul && ./arasul zugang privat automatisch'
pruefe "die Domain ist damit aus" "$(ja [ -z "$(wert ARASUL_DOMAIN)" ])"
nur_privat "zurueck auf privat"
aus="$(openssl s_client -connect "$WG:443" -servername "$D" </dev/null 2>/dev/null | openssl x509 -noout -issuer)"
pruefe "und ihr Zertifikat zeigt niemand mehr" "$(ja [ "$aus" = "$geraet" ])" "$aus"
als_kunde 'cd arasul && sudo -n bash scripts/security/setup-firewall.sh --ssh-port 22 --privat '"$WG" | tail -25
nur_privat "mit Firewall"
ende
