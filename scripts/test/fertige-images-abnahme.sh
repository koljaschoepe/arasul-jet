#!/bin/bash
# =============================================================================
# Installieren, aktualisieren, zurueck: mit fertigen Images (J70, 01.01.2027)
# =============================================================================
# Laeuft in der CI (Job "Fertige Images") auf einem x86-Laeufer, mit den Images
# aus `scripts/deploy/images-bauen.sh` hinter einem Webserver, wie sie spaeter am
# Release liegen. Gemessen werden Dauer und Platte.
#
#   1. Fassung 99.0.0 installieren
#   2. 99.0.1 einspielen, mit dem Skript, das auch das Dashboard ruft
#   3. zurueck auf 99.0.0, ohne eine Datei zu laden
#   4. 99.0.2 einspielen, deren Dateien teils fehlen und teils verdreht sind: das
#      Geraet baut genau diese selbst und laeuft danach
#
# DASS NICHTS GEBAUT WURDE, steht an drei Dingen: jeder Container laeuft mit dem
# Digest aus dem Artefakt, der Bau-Zwischenspeicher von Docker ist leer, und kein
# Grundabbild eines Baus (node, python, nginx) liegt am Geraet.
#
# Aufruf, als UID 1000 mit Docker und sudo, NUR AUF EINEM WEGWERF-RECHNER:
#   fertige-images-abnahme.sh <ordner mit arasul-*.tar.gz> <ordner der images> <ordner fuers geraet>
# Der Ordner der Images ist zugleich der des Webservers auf Port 8099, den die
# Artefakte als Quelle nennen.
# =============================================================================
set -uo pipefail
PAKETE="$(realpath "${1:?Ordner mit den Artefakten fehlt}")"
IMAGES="$(realpath "${2:?Ordner der Images fehlt}")"
ORT="$(realpath "${3:?Ordner fuer das Geraet fehlt}")"
LIB="$(cd "$(dirname "${BASH_SOURCE[0]}")/../lib" && pwd)"
# shellcheck source=scripts/lib/fertige-images.sh
source "${LIB}/fertige-images.sh"

rot=0
pruefe() { # <Beschriftung> <ja|nein> [Hinweis]
  if [ "$2" = ja ]; then printf 'gruen  %s%s\n' "$1" "${3:+  ($3)}"
  else rot=$((rot + 1)); printf 'ROT    %s%s\n' "$1" "${3:+  ($3)}"; fi
}
ja() { if "$@" >/dev/null 2>&1; then echo ja; else echo nein; fi; }
abschnitt() { printf '\n== %s ==\n' "$1"; }

T="$(mktemp -d)"
WEB_PID=''; MESS_PID=''
aufraeumen() {
  [ -z "$WEB_PID" ] || kill "$WEB_PID" 2>/dev/null
  [ -z "$MESS_PID" ] || kill "$MESS_PID" 2>/dev/null
  rm -rf "$T"
}
trap aufraeumen EXIT
ende() {
  if [ "$rot" -ne 0 ]; then
    local protokoll
    for protokoll in "$ORT"/arasul-*/data/updates/fassung/lauf.log; do
      [ -f "$protokoll" ] && { echo "--- $protokoll"; tail -700 "$protokoll"; }
    done
    echo; echo "Fertige Images: ROT, ${rot} Pruefung(en)."; exit 1
  fi
  echo; echo "Fertige Images: GRUEN"; exit 0
}

# --- Messen: Dauer, was danach belegt ist, und der hoechste Stand dazwischen --------
belegt_mb() { df -Pm "$ORT" | awk 'NR == 2 { print $3 }'; }
messen_an() {
  VOR_MB="$(belegt_mb)"; VOR_S=$SECONDS
  echo "$VOR_MB" > "$T/hoch"
  ( while sleep 2; do n="$(belegt_mb)"; [ "$n" -gt "$(cat "$T/hoch")" ] && echo "$n" > "$T/hoch"; done ) &
  MESS_PID=$!
}
messen_aus() { # <was>
  local jetzt dauer hoch
  dauer=$((SECONDS - VOR_S)); jetzt="$(belegt_mb)"
  kill "$MESS_PID" 2>/dev/null; wait "$MESS_PID" 2>/dev/null; MESS_PID=''
  hoch="$(cat "$T/hoch")"; [ "$jetzt" -le "$hoch" ] || hoch="$jetzt"
  echo "| $1 | ${dauer} s | $((jetzt - VOR_MB)) MB | $((hoch - VOR_MB)) MB |" | tee -a "$T/tabelle"
}

# --- Fragen an das Geraet ---------------------------------------------------------------
falsche() { # <ordner>: Dienste, deren Container nicht mit dem Image der Liste laeuft
  local dienst id config manifest aus=''
  for dienst in $EIGENE_DIENSTE; do
    read -r config manifest <<<"$(awk -v d="$dienst" '$1 == "image" && $3 == d { print $6, $7 }' "$1/arasul-images.txt")"
    id="$(docker inspect --format '{{.Image}}' "$dienst" 2>/dev/null)"
    if [ -z "$id" ] || { [ "$id" != "$config" ] && [ "$id" != "$manifest" ]; }; then aus="${aus:+$aus }$dienst"; fi
  done
  echo "$aus"
}
nichts_gebaut() { # <wann>
  local n
  n="$(docker system df --format '{{.Type}} {{.TotalCount}}' | sed -n 's/^Build Cache //p')"
  pruefe "$1: der Bau-Zwischenspeicher ist leer" "$(ja [ "$n" = 0 ])" "$n"
  n="$(docker images --format '{{.Repository}}:{{.Tag}}' | grep -E '^(node|python|nginx|alpine|debian):' | xargs)"
  pruefe "$1: kein Grundabbild eines Baus am Geraet" "$(ja [ -z "$n" ])" "$n"
}
fassung_am_geraet() { docker exec dashboard-backend printenv SYSTEM_VERSION 2>/dev/null; }
geladen() { grep -c "GET /arasul-image-.*-$1-amd64.tgz" "$T/web.log"; }
status_von() { sed -n 's/^  "status": "\(.*\)",$/\1/p' "$1/data/updates/fassung/status.json" 2>/dev/null; }
alle_gesund() {
  local frist=$((SECONDS + 240)) z
  while :; do
    z="$(docker ps -a --filter label=com.docker.compose.project=arasul-platform --format '{{.Names}} {{.Status}}' \
      | grep -E 'unhealthy|starting|Exited|Restarting|Created')"
    [ -z "$z" ] && { echo ja; return; }
    [ "$SECONDS" -lt "$frist" ] || { echo "$z" >&2; echo nein; return; }
    sleep 5
  done
}
einspielen() { # <aus ordner> <fassung> <lauf>
  mkdir -p "$1/data/updates/fassungen"
  cp "$PAKETE/arasul-$2.tar.gz" "$PAKETE/arasul-$2.tar.gz.sha256" "$1/data/updates/fassungen/"
  bash "$1/scripts/deploy/fassung-einspielen.sh" einspielen "$1/data/updates/fassungen/arasul-$2.tar.gz" "$2" "$3"
}
laeuft_mit() { # <ordner> <fassung>
  pruefe "Status fertig" "$(ja [ "$(status_von "$1")" = fertig ])" "$(status_von "$1")"
  pruefe "das Geraet laeuft mit $2" "$(ja [ "$(fassung_am_geraet)" = "$2" ])" "$(fassung_am_geraet)"
}
aus_dem_artefakt() { # <ordner>
  local f; f="$(falsche "$1")"
  pruefe "jeder Container laeuft mit dem Digest aus dem Artefakt" "$(ja [ -z "$f" ])" "$f"
}

abschnitt "0. Der Rechner"
docker version --format 'Docker {{.Server.Version}}'
docker info --format 'Speicherart {{.Driver}}, {{.DriverStatus}}'
pruefe "x86_64, UID 1000" "$(ja [ "$(uname -m) $(id -u)" = 'x86_64 1000' ])"
pruefe "ein leerer Rechner" "$(ja [ -z "$(docker ps -aq)$(docker images -q)" ])"
nichts_gebaut "vorher"
[ "$rot" -eq 0 ] || ende
(cd "$IMAGES" && exec python3 -u -m http.server 8099 --bind 127.0.0.1) > "$T/web.log" 2>&1 &
WEB_PID=$!
sleep 2

abschnitt "1. 99.0.0 installieren"
ALT="$ORT/arasul-99.0.0"; NEU="$ORT/arasul-99.0.1"; LETZTE="$ORT/arasul-99.0.2"
tar xzf "$PAKETE/arasul-99.0.0.tar.gz" -C "$ORT"
messen_an
(cd "$ALT" && ./install.sh --ohne-lokale-ki --ssh-behalten --passwort 'AbnahmeCi2026x' </dev/null)
rc=$?
messen_aus "Installation, Images geladen"
pruefe "install.sh endet mit 0" "$(ja [ "$rc" -eq 0 ])" "Rueckgabe $rc"
pruefe "alle Container gesund" "$(alle_gesund)"
aus_dem_artefakt "$ALT"
pruefe "sieben Dateien geladen" "$(ja [ "$(geladen 99.0.0)" = 7 ])" "$(geladen 99.0.0)"
nichts_gebaut "Installation"
[ "$rot" -eq 0 ] || ende

abschnitt "2. 99.0.1 einspielen"
messen_an
einspielen "$ALT" 99.0.1 hin
messen_aus "Update, Images geladen"
laeuft_mit "$NEU" 99.0.1
aus_dem_artefakt "$NEU"
pruefe "die Images von 99.0.0 liegen noch da" "$(ja docker image inspect arasul-platform-dashboard-backend:99.0.0)"
nichts_gebaut "Update"
[ "$rot" -eq 0 ] || ende

abschnitt "3. Zurueck auf 99.0.0"
vorher="$(wc -l < "$T/web.log")"
messen_an
bash "$NEU/scripts/deploy/fassung-einspielen.sh" zurueck her
messen_aus "Rueckweg, Images liegen noch da"
laeuft_mit "$ALT" 99.0.0
aus_dem_artefakt "$ALT"
pruefe "nichts geladen" "$(ja [ "$(wc -l < "$T/web.log")" = "$vorher" ])"
nichts_gebaut "Rueckweg"
[ "$rot" -eq 0 ] || ende

abschnitt "4. 99.0.2 einspielen, das Laden schlaegt teils fehl"
# Verdreht: das Backend. Gar nicht da: alles ausser Backend und Frontend.
printf 'x' >> "$IMAGES/arasul-image-dashboard-backend-99.0.2-amd64.tgz"
for dienst in $EIGENE_DIENSTE; do
  case "$dienst" in dashboard-*) ;; *) rm -f "$IMAGES/arasul-image-${dienst}-99.0.2-amd64.tgz" ;; esac
done
messen_an
einspielen "$ALT" 99.0.2 luecken
messen_aus "Update, sechs von sieben Images am Geraet gebaut"
laeuft_mit "$LETZTE" 99.0.2
f="$(falsche "$LETZTE")"
pruefe "nur die Oberflaeche kommt vom Release, der Rest ist gebaut" \
  "$(ja [ "$f" = "${EIGENE_DIENSTE/dashboard-frontend /}" ])" "$f"
pruefe "alle Container gesund" "$(alle_gesund)"
pruefe "die Images von 99.0.1 sind aufgeraeumt" \
  "$(ja [ -z "$(docker images --format '{{.Tag}}' | grep -x 99.0.1)" ])"
pruefe "die von 99.0.0, der Fassung davor, liegen noch da" "$(ja docker image inspect arasul-platform-dashboard-backend:99.0.0)"

abschnitt "Dauer und Platte"
echo "| Schritt | Dauer | danach mehr belegt | hoechster Stand |"
echo "| --- | --- | --- | --- |"
cat "$T/tabelle"
echo
awk '$1 == "image" { s += $4 } END { printf "Zu laden: %d MB\n", s / 1000000 }' "$ALT/arasul-images.txt"
ende
