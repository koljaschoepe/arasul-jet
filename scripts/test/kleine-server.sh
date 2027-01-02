#!/bin/bash
# =============================================================================
# Kleine und gemietete Server: die Regeln, ohne Server (J69, 31.12.2026)
# =============================================================================
# Mit Attrappen fuer ip, docker, ss, nproc, curl und tailscale:
#
#   1. Welche Adresse ist privat, welche oeffentlich.
#   2. Wo steht der Rechner: Buero, Mietserver, Anbieter mit NAT.
#   3. Worauf hoeren die Ports, auch wenn das private Netz spaeter kommt.
#   4. Die Vorabpruefung: jede verletzte Voraussetzung mit Abhilfe, alle auf
#      einmal, und install.sh aendert dabei keine einzige Datei.
#   5. Speichergrenzen nach Arbeitsspeicher; die kleine Postgres-Fassung ist bis
#      auf vier Werte die grosse.
#   6. ./arasul zugang: oeffentlich nie mit Startpasswort; IPv6 nur, wo Aufrufer
#      zu unterscheiden sind. ./arasul domain: nur oeffentlich, sonst bleibt alles.
#   7. Ein Geraet von frueher behaelt seine Ports (Compose ohne neue Zeilen).
#
# Der echte Lauf (VM, 4 GB, ohne IPv6, Portpruefung von aussen) steht in
# `mietserver-vm.sh`. Aufruf: bash scripts/test/kleine-server.sh
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
unset ARASUL_ZUGANG ARASUL_BIND_ADRESSE ARASUL_PRIVATE_ADRESSE COMPOSE_PROFILES HTTP_PORT HTTPS_PORT FIRMENORDNER_PORT
FEHLER=0
gleich() { # name erwartet bekommen
  if [ "$2" = "$3" ]; then printf '   ok    %s\n' "$1"; else
    printf '   FEHLT %s\n      erwartet: %s\n      bekommen: %s\n' "$1" "$2" "$3"; FEHLER=1
  fi
}
ja() { if "$@" >/dev/null 2>&1; then echo ja; else echo nein; fi; }

# --- Attrappen -----------------------------------------------------------------
A="$TMP/a"; mkdir -p "$A" "$TMP/bin"
attrappe() { cat > "$TMP/bin/$1"; chmod +x "$TMP/bin/$1"; }
attrappe ip <<'SH'
#!/bin/bash
case "$*" in
  *"type wireguard"*) cat "$A/wireguard" 2>/dev/null ;;
  *"-6 route"*) cat "$A/weg6" 2>/dev/null ;;
  *addr*) n=1; while read -r s a; do n=$((n+1)); case "$a" in *:*) f=inet6 ;; *) f=inet ;; esac; echo "$n: $s    $f $a scope global $s"; done < "$A/adressen" ;;
esac
exit 0
SH
attrappe docker <<'SH'
#!/bin/bash
echo "docker $*" >> "$A/docker.log"
[ -e "$A/docker-weg" ] && exit 1
case "$1 $2" in
  "compose version") cat "$A/compose-fassung" ;;
  "info --format") case "$3" in *MemoryLimit*) cat "$A/speichergrenze" ;; *DockerRootDir*) echo "$A" ;; esac ;;
  "inspect --format") cat "$A/proxy" 2>/dev/null || exit 1 ;;
  "version --format") cat "$A/docker-fassung" 2>/dev/null ;;
  "compose exec") case "$*" in *json_build_object*) cat "$A/personen.json" 2>/dev/null ;; *string_agg*) cat "$A/personen" 2>/dev/null ;; *"AS konten"*) cat "$A/konten" 2>/dev/null || echo 1 ;; *zweiter_faktor*) cat "$A/ohne_faktor" 2>/dev/null ;; *) cat "$A/startpasswoerter" ;; esac ;;
  "compose ps") [ ! -e "$A/halb" ] || echo abc ;;
  "compose up") [ ! -e "$A/up-rot" ] || exit 1
    # Einmal halb: der alte Container ist weg, der neue steht noch nicht.
    if [ -e "$A/up-halb" ]; then rm -f "$A/up-halb" "$A/proxy"; : > "$A/halb"; exit 1; fi
    rm -f "$A/halb"; echo "true $ARASUL_BIND_ADRESSE" > "$A/proxy" ;;
esac
exit 0
SH
attrappe ss <<'SH'
#!/bin/bash
while read -r a; do echo "LISTEN 0 4096 $a 0.0.0.0:*"; done < "$A/ports"
SH
attrappe nproc <<'SH'
#!/bin/bash
cat "$A/kerne"
SH
attrappe curl <<'SH'
#!/bin/bash
# `./arasul domain` fragt Arasul unter dem Namen; "$A/stumm" heisst: keine Antwort.
case "$*" in *--resolve*) echo "$*" >> "$A/curl.log"; [ ! -e "$A/stumm" ]; exit ;; esac
printf '%s' "$(cat "$A/registry")"
SH
attrappe df <<'SH'
#!/bin/bash
echo "Filesystem 1024-blocks Used Available Capacity Mounted"
echo "/dev/x 1 1 $(( $(cat "$A/frei") * 1024 * 1024 )) 1% /"
SH
attrappe tailscale <<'SH'
#!/bin/bash
[ "$1 $2" = "ip -4" ] && cat "$A/tailscale" 2>/dev/null
exit 0
SH
attrappe uname <<'SH'
#!/bin/bash
[ "$1" = -m ] && { cat "$A/architektur"; exit 0; }
exec /usr/bin/uname "$@"
SH
attrappe nvidia-smi <<'SH'
#!/bin/bash
exit 1
SH
attrappe getent <<'SH'
#!/bin/bash
[ "$1" = ahosts ] && { sed 's/$/ STREAM/' "$A/dns" 2>/dev/null; exit 0; }
[ "$1 $2" = "passwd 1000" ] && [ -s "$A/uid1000" ] && cat "$A/uid1000" && exit 0
exit 2
SH
attrappe id <<'SH'
#!/bin/bash
[ "$*" = -u ] && [ -s "$A/uid" ] && { cat "$A/uid"; exit 0; }
exec /usr/bin/id "$@"
SH
# Nur fuer `./arasul domain`: was Traefik zeigt, steht in "$A/gezeigt".
attrappe openssl <<'SH'
#!/bin/bash
case "$*" in
  s_client*) cat "$A/gezeigt" ;;
  *-in*-fingerprint*) echo geraet ;;
  *-fingerprint*) cat ;;
  *-checkhost*|*-checkip*) echo "does match certificate" ;;
  x509) cat ;;
esac
SH
export A PATH="$TMP/bin:$PATH"

W="$TMP/wurzel"
heil() { # ein Rechner, dem nichts fehlt
  rm -rf "$A" "$W"; mkdir -p "$A" "$W/proc/self" "$W/proc/net" "$W/run/systemd/system" "$W/sys/class/dmi/id"
  printf 'eth0 192.168.1.20/24\n' > "$A/adressen"
  echo 5.0.1 > "$A/compose-fassung"; echo true > "$A/speichergrenze"; echo 2 > "$A/kerne"
  printf '127.0.0.53%%lo:53\n0.0.0.0:22\n' > "$A/ports"; echo 401 > "$A/registry"; echo 60 > "$A/frei"
  echo x86_64 > "$A/architektur"; echo 1000 > "$A/uid"
  echo 'MemTotal:        4009000 kB' > "$W/proc/meminfo"
  echo '1 0 8:1 / / rw,relatime shared:1 - ext4 /dev/x rw' > "$W/proc/self/mountinfo"
  : > "$W/proc/net/if_inet6"
}
export ZUGANG_WURZEL="$W" VORAB_WURZEL="$W" TEGRA_RELEASE_DATEI="$TMP/kein-jetson"
# shellcheck source=scripts/lib/lokale-ki.sh
source "$WURZEL/scripts/lib/lokale-ki.sh"
# shellcheck source=scripts/lib/zugang.sh
source "$WURZEL/scripts/lib/zugang.sh"
# shellcheck source=scripts/lib/vorabpruefung.sh
source "$WURZEL/scripts/lib/vorabpruefung.sh"

echo "-> 1. Adressen"
for a in 10.1.2.3 172.16.0.1 172.31.9.9 192.168.0.4 100.64.0.1 100.127.1.1 169.254.1.1 127.0.0.1 fd7a:115c::1 fe80::1 FD00::1 ::1; do
  gleich "$a" privat "$(adresse_art "$a")"
done
for a in 8.8.8.8 172.32.0.1 172.15.0.1 100.63.0.1 100.128.0.1 192.169.0.1 203.0.113.10 2a01:4f8::1 2001:db8::10; do
  gleich "$a" oeffentlich "$(adresse_art "$a")"
done
for a in '' arasul 1.2.3 1.2.3.400 '1.2.3.4;ls'; do gleich "keine Adresse: '$a'" keine "$(adresse_art "$a")"; done

echo "-> 2. Wo steht der Rechner"
lage() { printf '%b' "$1" > "$A/adressen"; zugang_entscheiden "${2:-}" 2>/dev/null || echo abgelehnt; }
heil
gleich "Buero" firmennetz "$(lage 'eth0 192.168.1.20/24\n')"
gleich "Buero, der Router verteilt weltweites IPv6" firmennetz "$(lage 'eth0 192.168.1.20/24\neth0 2a02:810::5/64\n')"
gleich "Mietserver" privat "$(lage 'eth0 203.0.113.10/32\neth0 2a01:4f8::1/64\n')"
gleich "Mietserver nur mit IPv6" privat "$(lage 'eth0 2a01:4f8::1/64\n')"
gleich "  auch mit Tailscale daneben" privat "$(lage 'eth0 2a01:4f8::1/64\ntailscale0 100.90.1.2/32\n')"
gleich "Mietserver mit zweitem, privatem Netz" privat "$(lage 'eth0 203.0.113.10/32\nenp7s0 10.0.0.2/32\n')"
gleich "Dockers Bruecken zaehlen nicht" firmennetz "$(lage 'eth0 192.168.1.20/24\nbr-0123456789ab 203.0.113.1/24\n')"
gleich "eine Bruecke des Hauses zaehlt" privat "$(lage 'br-lan 203.0.113.1/24\n')"
echo aws > "$TMP/x"; mkdir -p "$W/run/cloud-init"; cp "$TMP/x" "$W/run/cloud-init/cloud-id"
gleich "Anbieter mit NAT: cloud-id" privat "$(lage 'eth0 172.31.4.4/20\n')"
echo nocloud > "$W/run/cloud-init/cloud-id"
gleich "cloud-init im eigenen Haus" firmennetz "$(lage 'eth0 192.168.1.20/24\n')"
echo Hetzner > "$W/sys/class/dmi/id/sys_vendor"
gleich "Anbieter mit NAT: Hersteller" privat "$(lage 'eth0 10.0.0.2/32\n')"
heil
gleich "Mietserver, Wunsch firmennetz" abgelehnt "$(lage 'eth0 203.0.113.10/32\n' firmennetz)"
gleich "Mietserver, Wunsch oeffentlich: faengt privat an" privat "$(lage 'eth0 203.0.113.10/32\n' oeffentlich)"
gleich "Buero, Wunsch privat" privat "$(lage 'eth0 192.168.1.20/24\n' privat)"
gleich "unbekannter Wunsch" abgelehnt "$(lage 'eth0 192.168.1.20/24\n' offen)"

echo "-> 3. Bindung"
heil
printf 'eth0 203.0.113.10/32\nenp7s0 10.0.0.2/32\n' > "$A/adressen"
gleich "firmennetz: IPv4" 0.0.0.0 "$(zugang_bindung firmennetz)"
gleich "privat, noch kein Netz: zu" 127.0.0.1 "$(zugang_bindung privat)"
gleich "privat, von Hand" 10.0.0.2 "$(zugang_bindung privat 10.0.0.2)"
gleich "privat, von Hand, Adresse fehlt: zu" 127.0.0.1 "$(zugang_bindung privat 10.0.0.9)"
gleich "von Hand oeffentlich: abgelehnt" ja "$(ja grep -q 'oeffentliche Adresse' <<<"$(zugang_adresse_pruefen 203.0.113.10)")"
gleich "von Hand fremd: abgelehnt" ja "$(ja grep -q 'keiner Schnittstelle' <<<"$(zugang_adresse_pruefen 10.0.0.9)")"
gleich "von Hand richtig" '' "$(zugang_adresse_pruefen 10.0.0.2)"
echo '5: wg0: <POINTOPOINT> mtu 1420' > "$A/wireguard"; echo 'wg0 10.99.0.1/24' >> "$A/adressen"
gleich "WireGuard" 10.99.0.1 "$(zugang_bindung privat)"
echo 100.90.1.2 > "$A/tailscale"
gleich "Tailscale kennt eine Adresse, sie ist aber nicht da" 10.99.0.1 "$(zugang_bindung privat)"
echo 'tailscale0 100.90.1.2/32' >> "$A/adressen"
gleich "Tailscale geht vor" 100.90.1.2 "$(zugang_bindung privat)"

E="$TMP/env"
printf 'ARASUL_ZUGANG=privat\nARASUL_BIND_ADRESSE=127.0.0.1\n' > "$E"
gleich "das Netz kommt spaeter: nachgezogen" 100.90.1.2 "$(zugang_auffrischen "$E")"
gleich "  die .env traegt es" 100.90.1.2 "$(_ki_env_lesen "$E" ARASUL_BIND_ADRESSE)"
gleich "  beim zweiten Mal nichts" '' "$(zugang_auffrischen "$E")"
gleich "  localhost ist dann zu" https://100.90.1.2 "$(zugang_basis_url "$E")"
printf 'eth0 203.0.113.10/32\n' > "$A/adressen"; rm -f "$A/wireguard" "$A/tailscale"
gleich "das Netz faellt weg: es bleibt zu" '' "$(zugang_auffrischen "$E")"
gleich "  und oeffnet nichts" 100.90.1.2 "$(_ki_env_lesen "$E" ARASUL_BIND_ADRESSE)"
printf 'ARASUL_ZUGANG=privat\n' > "$E"; zugang_auffrischen "$E" >/dev/null
gleich "privat ohne Bindung wird geschlossen" 127.0.0.1 "$(_ki_env_lesen "$E" ARASUL_BIND_ADRESSE)"
printf 'A=1\n' > "$E"
gleich "Geraet von frueher: nichts" '' "$(zugang_auffrischen "$E")"
gleich "  die .env bleibt" A=1 "$(cat "$E")"
gleich "  localhost" https://localhost "$(zugang_basis_url "$E")"
gleich "IPv6 da" 0 "$(rechner_ohne_ipv6)"; rm "$W/proc/net/if_inet6"
gleich "IPv6 fehlt" 1 "$(rechner_ohne_ipv6)"

echo "-> 4. Vorabpruefung"
G="$TMP/geraet"; mkdir -p "$G"
pruefung() { vorabpruefung "${1:-nein}" "$G" "${2:-0.0.0.0}"; }
heil
gleich "ein Rechner, dem nichts fehlt" ja "$(ja pruefung)"
gleich "  und die Liste ist leer" '' "$(pruefung)"
faellt() { # name muster abhilfe
  local aus; aus="$(pruefung nein "${4:-0.0.0.0}")"
  gleich "$1" ja "$(ja grep -q -- "$2" <<<"$aus")"
  gleich "  mit Abhilfe" ja "$(ja grep -q -- "$3" <<<"$aus")"
  heil
}
echo armv7l > "$A/architektur"; faellt "Architektur" 'armv7l' '64-Bit'
rmdir "$W/run/systemd/system"; faellt "kein systemd" 'ohne systemd' 'KVM'
echo 1 > "$A/kerne"; faellt "ein Kern" '1 Prozessorkern' 'naechste Groesse'
echo 'MemTotal: 2000000 kB' > "$W/proc/meminfo"; faellt "2 GB" 'Arbeitsspeicher' 'naechste Groesse'
echo 12 > "$A/frei"; faellt "Platte voll" '12 GB frei' 'Platz schaffen'
echo 2.17.3 > "$A/compose-fassung"; faellt "altes Compose" '2.17.3 ist zu alt' 'get.docker.com'
: > "$A/compose-fassung"; faellt "kein Compose" 'Plugin V2' 'docker-compose-plugin'
: > "$A/docker-weg"; faellt "Docker antwortet nicht" 'antwortet diesem Benutzer nicht' 'usermod -aG docker'
echo false > "$A/speichergrenze"; faellt "keine Speichergrenzen" 'nicht begrenzen' 'cgroup_enable=memory'
echo '1 0 8:1 / / rw,relatime - ext4 /dev/x rw' > "$W/proc/self/mountinfo"; faellt "Mount-Weitergabe" 'gibt Einhaengungen nicht' 'make-rshared'
echo 000 > "$A/registry"; faellt "Registry" 'nicht erreichbar' 'Port 443'
echo 1001 > "$A/uid"; faellt "UID 1001, 1000 fehlt" 'UID 1001' 'benutzer-anlegen'
echo 1001 > "$A/uid"; echo 'kunde:x:1000:1000::/home/kunde:/bin/bash' > "$A/uid1000"; faellt "UID 1001, 1000 heisst kunde" 'hier: kunde' 'Als kunde anmelden'
echo 0 > "$A/uid"; faellt "root" 'nicht als root' './install.sh --benutzer-anlegen'
for p in 80 443 8443 8080; do echo "*:$p" > "$A/ports"; faellt "Port $p belegt" "Port $p ist schon belegt" 'ss -ltnp'; done
echo '[::]:443' > "$A/ports"; faellt "Port 443 belegt, privat gebunden" 'Port 443' 'ss -ltnp' 10.0.0.2
echo '127.0.0.2:443' > "$A/ports"
gleich "127.0.0.2:443 stoert 127.0.0.1 nicht" ja "$(ja pruefung nein 127.0.0.1)"
gleich "  aber alle Adressen schon" nein "$(ja pruefung nein 0.0.0.0)"
heil; echo '0.0.0.0:18443' > "$A/ports"
gleich "18443 ist nicht 8443" ja "$(ja pruefung)"
heil
gleich "lokale KI ohne Grafikkarte" ja "$(ja grep -q 'keine NVIDIA-Grafikkarte' <<<"$(pruefung ja)")"

echo "   install.sh: alles auf einmal, keine Datei geaendert"
heil
mkdir -p "$G/scripts"; cp "$WURZEL/install.sh" "$G/"; cp -R "$WURZEL/scripts/lib" "$WURZEL/scripts/setup" "$G/scripts/"
printf '{\n  "fassung": "9.9.9",\n  "stand": "x"\n}\n' > "$G/arasul-release.json"
echo 1 > "$A/kerne"; echo 'MemTotal: 2000000 kB' > "$W/proc/meminfo"; echo 12 > "$A/frei"; echo '*:443' > "$A/ports"; echo 1001 > "$A/uid"
stand() { (cd "$TMP" && find geraet heim -type f -exec cksum {} + 2>/dev/null | sort); }
mkdir -p "$TMP/heim"
vor="$(stand)"; : > "$A/docker.log"
aus="$(HOME="$TMP/heim" bash "$G/install.sh" --ohne-lokale-ki --passwort 'AbnahmeCi2026x' </dev/null 2>&1)"; rc=$?
gleich "bricht ab" 1 "$rc"
for m in Prozessorkern Arbeitsspeicher 'GB frei' 'Port 443' 'UID 1001'; do gleich "  nennt: $m" ja "$(ja grep -q "$m" <<<"$aus")"; done
gleich "  sagt, dass nichts geaendert wurde" ja "$(ja grep -q 'Geaendert wurde nichts' <<<"$aus")"
gleich "  keine Datei anders" "$vor" "$(stand)"
gleich "  Docker nur gelesen" '' "$(grep -vE '^docker (ps|info|volume ls|compose version)' "$A/docker.log" || true)"
aus="$(HOME="$TMP/heim" bash "$G/install.sh" --passwort 'AbnahmeCi2026x' </dev/null 2>&1)"
gleich "ohne KI-Schalter: der Hinweis UND die Liste" jaja "$(ja grep -q -- '--ohne-lokale-ki' <<<"$aus")$(ja grep -q 'Port 443' <<<"$aus")"
heil; printf 'eth0 203.0.113.10/32\n' > "$A/adressen"
aus="$(HOME="$TMP/heim" bash "$G/install.sh" --ohne-lokale-ki --zugang firmennetz </dev/null 2>&1)"; rc=$?
gleich "Mietserver mit --zugang firmennetz: Abbruch, nichts geaendert" "1$vor" "$rc$(stand)"

echo "-> 5. Speichergrenzen"
heil
grenzen() { (export ARASUL_RAM_MB="$1"; source "$WURZEL/scripts/setup/detect-platform.sh"; get_config_for_profile server_ohne_ki); }
summe() { # Dienste ohne Profil, dazu docker-proxy und egress-proxy mit je 128 MB
  grenzen "$1" | awk -F= '/^RAM_LIMIT_/ && !/FIRMENORDNER/ { w=$2; if (w ~ /G$/) { sub(/G/,"",w); w*=1024 } else sub(/M/,"",w); s+=w } END { print s+256 }'
}
gleich "4 GB: die Grenzen lassen Platz fuer System und Apps" ja "$(ja [ "$(summe 3900)" -le 2900 ])"
gleich "8 GB: ebenso" ja "$(ja [ "$(summe 7800)" -le 5200 ])"
gleich "4 GB: Postgres nicht 4 GB" RAM_LIMIT_POSTGRES=640M "$(grenzen 3900 | grep POSTGRES=6)"
gleich "2 Kerne: niemand verlangt mehr" 'CPU_LIMIT_POSTGRES=2 CPU_LIMIT_DASHBOARD=2' "$(grenzen 3900 | grep '^CPU_' | tr '\n' ' ' | sed 's/ $//')"
gleich "kein Modell" '' "$(grenzen 3900 | grep MODEL || true)"
gleich "das Compose verlangt sonst fest hoechstens 2 Kerne" '' \
  "$(grep -hE "^ *cpus: *'?[0-9.]+'?" "$WURZEL"/compose/*.yaml | tr -dc '0-9.\n' | awk '$1 > 2' || true)"
# Der Bootstrap wendet das Profil der HARDWARE an; ohne lokale KI muss daraus das
# des Servers werden. In der VM blieb sonst Postgres bei vier Kernen.
P="$TMP/profil"; mkdir -p "$P/scripts/setup" "$P/config"; cp "$WURZEL/scripts/setup/detect-platform.sh" "$P/scripts/setup/"
cp -R "$WURZEL/config/platforms" "$WURZEL/config/modelle" "$P/config/"
angewendet() { # <ja|nein> -> JETSON_PROFILE der erzeugten Datei
  printf 'ARASUL_LOKALE_KI=%s\n' "$1" > "$P/.env"
  (export ARASUL_RAM_MB=3900; source "$P/scripts/setup/detect-platform.sh"; get_device_profile() { echo server_generic; }
    generate_env_config >/dev/null 2>&1; sed -n 's/^JETSON_PROFILE=//p' "$P/.env.jetson")
}
gleich "Bootstrap ohne lokale KI: Profil des Servers" server_ohne_ki "$(angewendet nein)"
gleich "Bootstrap mit lokaler KI: unveraendert" nein "$(ja grep -q ohne_ki <<<"$(angewendet ja)")"
# Kommentare duerfen verschieden sein, Werte nur diese vier.
werte() { grep -vE '^[[:space:]]*(#|$)' "$1"; }
gleich "postgresql.klein.conf weicht nur in vier Werten ab" 'effective_cache_size maintenance_work_mem shared_buffers work_mem ' \
  "$(diff <(werte "$WURZEL/config/postgres/postgresql.conf") <(werte "$WURZEL/config/postgres/postgresql.klein.conf") | awk '/^[<>]/ { print $2 }' | sort -u | tr '\n' ' ')"

echo "-> 6. ./arasul zugang"
heil
B="$TMP/betrieb"; mkdir -p "$B/scripts"; cp "$WURZEL/arasul" "$B/"; cp -R "$WURZEL/scripts/lib" "$B/scripts/"
printf 'eth0 203.0.113.10/32\nenp7s0 10.0.0.2/32\n' > "$A/adressen"
printf 'ARASUL_ZUGANG=privat\nARASUL_BIND_ADRESSE=127.0.0.1\n' > "$B/.env"; echo 'true 127.0.0.1' > "$A/proxy"
export ZUGANG_PAUSE=0
z() { (cd "$B" && bash ./arasul zugang "$@" 2>&1); }
wert() { _ki_env_lesen "$B/.env" "$1"; }
echo 1 > "$A/startpasswoerter"
gleich "oeffentlich mit Startpasswort: abgelehnt" nein "$(ja z oeffentlich)"
gleich "  und zu geblieben" 'privat 127.0.0.1' "$(wert ARASUL_ZUGANG) $(wert ARASUL_BIND_ADRESSE)"
gleich "  nennt den Weg" ja "$(ja grep -q 'reset-password' <<<"$(z oeffentlich)")"
: > "$A/startpasswoerter"
gleich "Datenbank antwortet nicht: abgelehnt" nein "$(ja z oeffentlich)"
echo 0 > "$A/startpasswoerter"
gleich "Passwort gewechselt: geht" ja "$(ja z oeffentlich)"
gleich "  Docker unbekannt: nur IPv4, Traefik umgestellt" 'oeffentlich 0.0.0.0 true 0.0.0.0 standard' "$(wert ARASUL_ZUGANG) $(wert ARASUL_BIND_ADRESSE) $(cat "$A/proxy") $(wert ARASUL_EINGANG)"
echo 0 > "$A/konten"; gleich "noch kein Konto: abgelehnt" nein "$(ja z oeffentlich)"; rm "$A/konten"
eingang() { z oeffentlich >/dev/null; echo "$(wert ARASUL_EINGANG) $(wert ARASUL_BIND_ADRESSE)"; }
echo 27.5.1 > "$A/docker-fassung"; gleich "Docker 27: nur IPv4" 'standard 0.0.0.0' "$(eingang)"
gleich "  und sagt es" ja "$(ja grep -q 'IPv6 ist zu' <<<"$(z)")"
echo 29.1.4 > "$A/docker-fassung"; gleich "Docker 29: alle Adressen, eigenes Netz mit IPv6" 'ipv6 ' "$(eingang)"
mkdir -p "$W/etc/docker"; echo '{"ip6tables": false}' > "$W/etc/docker/daemon.json"; gleich "ohne Dockers Regeln fuer IPv6: nur IPv4" 'standard 0.0.0.0' "$(eingang)"; rm "$W/etc/docker/daemon.json"
echo 'default via fe80::1 dev eth0 proto ra' > "$A/weg6"; mkdir -p "$W/proc/sys/net/ipv6/conf/eth0"; echo 1 > "$W/proc/sys/net/ipv6/conf/eth0/accept_ra"; echo 0 > "$W/proc/sys/net/ipv6/conf/eth0/forwarding"
gleich "der Kern haelt den Weg selbst: nur IPv4" 'standard 0.0.0.0' "$(eingang)"
echo 0 > "$W/proc/sys/net/ipv6/conf/eth0/accept_ra"; gleich "  networkd haelt ihn: IPv6" 'ipv6 ' "$(eingang)"
mv "$W/proc/net/if_inet6" "$TMP/if6"; gleich "Rechner ohne IPv6: nur IPv4" 'standard 0.0.0.0' "$(eingang)"; mv "$TMP/if6" "$W/proc/net/if_inet6"
cp "$A/adressen" "$TMP/adr"; echo 27.5.1 > "$A/docker-fassung"; echo 'eth0 2a01:4f8::1/64' > "$A/adressen"
gleich "nur IPv6 und altes Docker: bleibt erreichbar" 'standard ' "$(eingang)"; cp "$TMP/adr" "$A/adressen"
printf 'eth0 10.0.0.2/32\neth0 2a01:4f8::1/64\n' > "$A/adressen"
gleich "  auch mit privater IPv4 daneben" 'standard ' "$(eingang)"; cp "$TMP/adr" "$A/adressen"
z privat >/dev/null; : > "$A/up-rot"
gleich "Traefik startet so nicht: zurueck auf privat" 'nein privat 127.0.0.1 standard' "$(ja z oeffentlich) $(wert ARASUL_ZUGANG) $(wert ARASUL_BIND_ADRESSE) $(wert ARASUL_EINGANG)"
rm "$A/up-rot"; : > "$A/up-halb"
gleich "die Selbstheilung kommt dazwischen: der zweite Versuch geht" 'ja oeffentlich true 0.0.0.0' "$(ja z oeffentlich) $(wert ARASUL_ZUGANG) $(cat "$A/proxy")"
printf 'ARASUL_ZUGANG=oeffentlich\nARASUL_BIND_ADRESSE=\n' > "$B/.env"; echo 29.1.4 > "$A/docker-fassung"; zugang_auffrischen "$B/.env" >/dev/null
gleich "oeffentlich seit vor 0.15.0: der Eingang kommt beim Update dazu" 'ipv6 ' "$(wert ARASUL_EINGANG) $(wert ARASUL_BIND_ADRESSE)"
echo 2 > "$A/ohne_faktor"
gleich "Administratoren ohne zweiten Faktor: Hinweis, und es geht" 'ja ja' "$(ja z oeffentlich) $(ja grep -q '2 Administrator(en) ohne zweiten Faktor' <<<"$(z oeffentlich)")"
echo 0 > "$A/ohne_faktor"
gleich "  mit zweitem Faktor: kein Hinweis" nein "$(ja grep -q 'zweiten Faktor' <<<"$(z oeffentlich)")"
# Wer noch etwas tun muss, vor dem Oeffnen (J78). Die Abfrage selbst prueft
# apps/dashboard-backend/__tests__/pg/zugangPersonen.test.js.
vor="$(cat "$B/.env")"; : > "$A/docker.log"
echo '{"version" : 1, "startpasswort" : ["petra"]}' > "$A/personen.json"; printf '3\npetra\nadmin, chefin\n' > "$A/personen"
gleich "pruefen nennt beide Gruppen mit Namen" 'ja ja' "$(ja grep -q 'Startpasswort: *petra$' <<<"$(z pruefen)") $(ja grep -q 'Ohne zweiten Faktor: *admin, chefin ' <<<"$(z pruefen)")"
gleich "  fuer Programme genau eine Zeile JSON" "$(cat "$A/personen.json")" "$(z pruefen --json)"
printf '3\n\nadmin\n' > "$A/personen"
gleich "  niemand mit Startpasswort: die zweite Gruppe rutscht nicht hinein" 'ja ja' "$(ja grep -q 'Startpasswort: *niemand$' <<<"$(z pruefen)") $(ja grep -q 'Ohne zweiten Faktor: *admin ' <<<"$(z pruefen)")"
printf '0\n\n\n' > "$A/personen"; gleich "  noch kein Konto" ja "$(ja grep -q 'noch kein Konto' <<<"$(z pruefen)")"
rm "$A/personen" "$A/personen.json"
gleich "  die Datenbank schweigt: Fehler, und auf stdout nichts" 'nein ' "$(ja z pruefen) $(cd "$B" && bash ./arasul zugang pruefen --json 2>/dev/null)"
gleich "  unbekannter Schalter: Fehler" nein "$(ja z pruefen --xml)"
gleich "  geaendert ist nichts" "$vor nein" "$(cat "$B/.env") $(ja grep -q 'compose up' "$A/docker.log")"
d() { (cd "$B" && DOMAIN_WARTEN=0 DOMAIN_ANTWORT_WARTEN=0 bash ./arasul domain "$@" 2>&1); }
D=arasul.example.org; mkdir -p "$B/config/traefik/certs"; : > "$B/config/traefik/certs/arasul.crt"
for n in arasul 203.0.113.10 arasul.local 'a b.de' 'arasul.firma.de;x' -x.de arasul.firma.1; do gleich "Domain '$n': abgelehnt" nein "$(ja d "$n")"; done
gleich "Domain ohne DNS-Eintrag: abgelehnt" ja "$(ja grep -q 'nirgendwohin' <<<"$(d $D)")"
echo 203.0.113.10 > "$A/dns"; echo geraet > "$A/gezeigt"
gleich "es kommt kein Zertifikat: Fehler, und es bleibt ohne" 'nein ' "$(ja d $D) $(wert ARASUL_DOMAIN)"
: > "$A/up-rot"; gleich "Traefik startet so nicht: es bleibt ohne" 'nein ' "$(ja d $D) $(wert ARASUL_DOMAIN)"; rm "$A/up-rot"
echo fremd > "$A/gezeigt"
gleich "Zertifikat da: gesetzt, Grossschreibung egal" "ja $D" "$(ja d Arasul.Example.ORG) $(wert ARASUL_DOMAIN)"
gleich "  die Anmeldung kennt den Namen" ja "$(ja grep -q "https://$D" <<<"$(wert ALLOWED_ORIGINS)")"
gleich "  kein Hinweis auf eine fremde Adresse" nein "$(ja grep -q 'keine dieser Adressen' <<<"$(d $D)")"
gleich "  gefragt wird Arasul selbst unter dem Namen" ja "$(ja grep -q -- "--resolve $D:443:127.0.0.1 .*https://$D/api/health" "$A/curl.log")"
: > "$A/stumm"; aus="$(d $D; echo "rc=$?")"
gleich "Zertifikat da, aber Arasul antwortet dort nicht: kein Erfolg" 'ja ja nein' \
  "$(ja grep -q '^rc=1$' <<<"$aus") $(ja grep -q 'antwortet dort noch nicht' <<<"$aus") $(ja grep -q 'hat ein oeffentliches' <<<"$aus")"
gleich "  die Domain bleibt, der zweite Aufruf gelingt" "$D ja" "$(wert ARASUL_DOMAIN) $(rm "$A/stumm"; ja d $D)"
echo 198.51.100.9 > "$A/dns"; gleich "zeigt woandershin: Hinweis, und es geht" 'ja ja' "$(ja d $D) $(ja grep -q 'keine dieser Adressen' <<<"$(d $D)")"
gleich "aus: kein Name mehr" 'ja ' "$(ja d aus) $(wert ARASUL_DOMAIN)"
d $D >/dev/null; z privat >/dev/null
gleich "zurueck auf privat: die Domain ist aus" 'privat ' "$(wert ARASUL_ZUGANG) $(wert ARASUL_DOMAIN)"
gleich "privat: eine Domain wird abgelehnt" nein "$(ja d $D)"
z oeffentlich >/dev/null; printf 'HTTPS_PORT=8444\n' >> "$B/.env"
gleich "Port 443 verlegt: abgelehnt" nein "$(ja d $D)"
grep -v '^HTTPS_PORT=' "$B/.env" > "$TMP/env" && cp "$TMP/env" "$B/.env"
gleich "firmennetz auf dem Mietserver: abgelehnt" nein "$(ja z firmennetz)"
gleich "privat mit oeffentlicher Adresse: abgelehnt" nein "$(ja z privat 203.0.113.10)"
gleich "privat mit Adresse" ja "$(ja z privat 10.0.0.2)"
gleich "  Traefik hoert dort" 'true 10.0.0.2' "$(cat "$A/proxy")"
z oeffentlich >/dev/null; z auffrischen >/dev/null
gleich "oeffentlich: die genannte Adresse bleibt gemerkt" 'oeffentlich 10.0.0.2' "$(wert ARASUL_ZUGANG) $(wert ARASUL_PRIVATE_ADRESSE)"
z privat >/dev/null
gleich "  zurueck ohne Angabe: dort hoert Arasul wieder" 'privat true 10.0.0.2' "$(wert ARASUL_ZUGANG) $(cat "$A/proxy")"
cp "$A/adressen" "$TMP/adr"; printf 'eth0 203.0.113.10/32\n' > "$A/adressen"; z oeffentlich >/dev/null; z privat >/dev/null
gleich "  die Adresse fehlt gerade: zu, aber gemerkt" 'true 127.0.0.1 10.0.0.2' "$(cat "$A/proxy") $(wert ARASUL_PRIVATE_ADRESSE)"
cp "$TMP/adr" "$A/adressen"; z auffrischen >/dev/null
gleich "  sie kommt wieder: nachgezogen" 'true 10.0.0.2' "$(cat "$A/proxy")"
echo 100.90.1.2 > "$A/tailscale"; printf 'eth0 203.0.113.10/32\ntailscale0 100.90.1.2/32\n' > "$A/adressen"
gleich "  sie ist weg, ein anderes privates Netz ist da: das gilt, mit Hinweis" 'ja true 100.90.1.2 ' "$(ja grep -q '10.0.0.2 gibt es hier nicht mehr' <<<"$(z privat)") $(cat "$A/proxy") $(wert ARASUL_PRIVATE_ADRESSE)"
cat "$TMP/adr" >> "$A/adressen"; z privat 10.0.0.2 >/dev/null; z privat automatisch >/dev/null
gleich "  automatisch: das gefundene Netz statt der genannten Adresse" 'true 100.90.1.2 ' "$(cat "$A/proxy") $(wert ARASUL_PRIVATE_ADRESSE)"
rm "$A/tailscale"; cp "$TMP/adr" "$A/adressen"; z privat 10.0.0.2 >/dev/null
echo 'false 10.0.0.2' > "$A/proxy"; z auffrischen >/dev/null
gleich "auffrischen: ein stehender Traefik startet" 'true 10.0.0.2' "$(cat "$A/proxy")"
rm "$A/proxy"; : > "$A/docker.log"; z auffrischen >/dev/null
gleich "auffrischen: ohne Traefik (./arasul stop) legt es keinen an" nein "$(ja grep -q 'compose up' "$A/docker.log")"
printf 'A=1\n' > "$B/.env"; : > "$A/docker.log"; z auffrischen >/dev/null
gleich "auffrischen: ein Geraet von frueher bleibt unberuehrt" 'A=1' "$(cat "$B/.env")$(cat "$A/docker.log")"

echo "-> 7. Compose"
echte_docker="$(PATH="${PATH#*:}" command -v docker || true)"
if [ -n "$echte_docker" ] && "$echte_docker" compose version >/dev/null 2>&1; then
  ports() { # <env-inhalt> -> "host_ip:published>target" je Port
    printf 'POSTGRES_USER=a\nPOSTGRES_DB=a\nPOSTGRES_PASSWORD=a\nJWT_SECRET=a\n%b' "$1" > "$TMP/c.env"
    "$echte_docker" compose --project-directory "$WURZEL" -f "$WURZEL/compose/compose.core.yaml" --env-file "$TMP/c.env" config --format json 2>/dev/null \
      | python3 -c 'import json,sys
for p in json.load(sys.stdin)["services"]["reverse-proxy"]["ports"]: print(p.get("host_ip","")+":"+p["published"]+">"+str(p["target"]), end=" ")'
  }
  gleich "Geraet von frueher: alle Adressen" ':80>80 :443>443 :8443>8443 127.0.0.1:8080>8080 ' "$(ports '')"
  gleich "privat" '10.0.0.2:80>80 10.0.0.2:443>443 10.0.0.2:8443>8443 127.0.0.1:8080>8080 ' "$(ports 'ARASUL_BIND_ADRESSE=10.0.0.2\n')"
else
  echo "   uebersprungen, hier gibt es kein docker compose"
fi

echo
if [ "$FEHLER" -eq 0 ]; then echo "Kleine Server: gruen"; else echo "Kleine Server: ROT"; fi
exit "$FEHLER"
