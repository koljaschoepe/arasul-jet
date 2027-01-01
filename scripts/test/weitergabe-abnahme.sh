#!/bin/bash
# =============================================================================
# Vor Rueckgabe oder Verkauf: ist das Geraet danach wirklich leer? (J81, 01.01.2027)
# =============================================================================
# Laeuft in der CI (Job "Weitergabe") auf einem x86-Laeufer mit fertigen Images:
#
#   1. installieren und alles hinterlassen, was ein Kunde hinterlaesst: Person,
#      App samt Image, Datei im Firmenordner, Terminal-Nutzer, Sicherung am
#      Geraet, auf einem Datentraeger und an einem Ziel ausser Haus, WAL
#   2. GEGENPROBE: „Inhalte" und „Auslieferungszustand" fassen davon nichts an
#      und nennen es in Vorschau und Bericht
#   3. falscher Name, falsches Passwort: nichts passiert
#   4. der Knopf: der Bericht kommt ueber denselben Weg wie im Browser, ohne
#      Anmeldung, nur mit der Kennung des Starts
#   5. nachgesucht als root: kein Container, kein Volume, kein Nutzer, und auf
#      der Platte keiner der Marker. Die Kopien ausserhalb sind unveraendert
#   6. dasselbe Geraet laesst sich wieder installieren, und der Weg von Hand
#      (`sudo bash factory-reset.sh`) raeumt ebenso
#
# DIE MARKER. Ein Zufallswort an jeder Stelle, dazu echte Geheimnisse der
# Installation. Gesucht wird zweimal mit derselben Suche: VORHER muss sie jeden
# Marker an seiner Stelle finden, sonst beweist ihr Schweigen nachher nichts.
# Die Marker stehen nur in /dev/shm und in keiner Ausgabe, denn der Laeufer
# schreibt Ausgaben auf die Platte.
#
# Aufruf, als UID 1000 mit Docker und sudo:
#   WEGWERF_RECHNER=ja weitergabe-abnahme.sh <ordner mit arasul-*.tar.gz> \
#     <ordner der images> <ordner fuers geraet> <tests/probe-daten>
#
# NUR AUF EINEM WEGWERF-RECHNER, nie am Orin: das Skript loescht wirklich alles.
# =============================================================================
set -uo pipefail
PAKETE="$(realpath "${1:?Ordner mit dem Artefakt fehlt}")"
IMAGES="$(realpath "${2:?Ordner der Images fehlt}")"
GERAET="$(realpath "${3:?Ordner fuer das Geraet fehlt}")"
PROBE_APP="$(realpath "${4:?Pfad zu tests/probe-daten fehlt}")"
[ "${WEGWERF_RECHNER:-}" = ja ] || { echo "Nur auf einem Wegwerf-Rechner (WEGWERF_RECHNER=ja)." >&2; exit 2; }
if [ -n "$(docker ps -aq)" ]; then echo "Hier laufen schon Container. Abbruch." >&2; exit 2; fi

rot=0
pruefe() { # <Beschriftung> <ja|nein> [Hinweis]
  if [ "$2" = ja ]; then printf 'gruen  %s%s\n' "$1" "${3:+  ($3)}"
  else rot=$((rot + 1)); printf 'ROT    %s%s\n' "$1" "${3:+  ($3)}"; fi
}
ja() { if "$@" >/dev/null 2>&1; then echo ja; else echo nein; fi; }
nicht() { if "$@" >/dev/null 2>&1; then echo nein; else echo ja; fi; }
abschnitt() { printf '\n== %s ==\n' "$1"; }

T="$(mktemp -d -p /dev/shm)"
WEB_PID=''
STICK=/mnt/arasul-sicherung
ABLAGE=/srv/fremdes-ziel
aufraeumen() {
  [ -z "$WEB_PID" ] || kill "$WEB_PID" 2>/dev/null
  sudo sh -c '[ -f /run/fremdes-ziel.pid ] && kill "$(cat /run/fremdes-ziel.pid)"' 2>/dev/null
  rm -rf "$T"
}
trap aufraeumen EXIT
ende() {
  echo
  if [ "$rot" -ne 0 ]; then echo "Weitergabe: ROT, ${rot} Pruefung(en)."; exit 1; fi
  echo "Weitergabe: GRUEN"; exit 0
}

# --- Fragen an das Geraet -----------------------------------------------------------
BASIS=https://localhost
TOK=''; CODE=''
feld() { jq -r "$1 | values" "$T/rumpf" 2>/dev/null; }
ruf() { # <verb> <pfad> [leib]: setzt $CODE, der Rumpf liegt in $T/rumpf
  local -a mehr=()
  [ -n "${3:-}" ] && mehr=(-H 'content-type: application/json' --data-binary @-)
  [ -n "$TOK" ] && mehr+=(-H "authorization: Bearer $TOK")
  CODE="$(printf '%s' "${3:-}" | curl -sk -o "$T/rumpf" -w '%{http_code}' --max-time "${GEDULD:-600}" -X "$1" \
    "${mehr[@]}" "$BASIS$2")"
}
anmelden() { # <passwort>
  TOK=''
  ruf POST /api/auth/login "$(jq -cn --arg p "$1" '{username: "admin", password: $p}')"
  TOK="$(feld .token)"
  [ -n "$TOK" ]
}
alle_gesund() {
  local frist=$((SECONDS + 240)) z
  while :; do
    z="$(docker ps -a --filter label=com.docker.compose.project=arasul-platform --format '{{.Names}} {{.Status}}' \
      | grep -E 'unhealthy|starting|Exited|Restarting|Created')"
    [ -z "$z" ] && { echo ja; return; }
    [ "$SECONDS" -lt "$frist" ] || { echo "$z" >&2; echo nein; return; }
    sleep 3
  done
}
installieren() { # <passwort>
  local rc ok
  (cd "$GERAET" && ./install.sh --ohne-lokale-ki --ssh-behalten --passwort "$1" </dev/null) > "$T/install.log" 2>&1
  rc=$?
  [ "$rc" = 0 ] || tail -60 "$T/install.log"
  pruefe "installiert" "$(ja [ "$rc" = 0 ])" "Rueckgabe $rc"
  pruefe "alle Container gesund" "$(alle_gesund)"
  anmelden "$1" && ok=ja || ok=nein
  pruefe "Anmeldung mit dem Startpasswort" "$ok" "HTTP $CODE"
  [ "$rot" -eq 0 ] || ende
}
ordner_von() { docker volume inspect -f '{{.Mountpoint}}' "arasul-platform_$1" 2>/dev/null; }

# --- Die Marker -----------------------------------------------------------------------
MARKE="marke$(openssl rand -hex 10)"
DATEI=data/firmenordner/ablage/posix/projects/abnahme/vertrag.txt
finde() { sudo grep -rlaF -f "$T/muster" "$@" 2>/dev/null; } # jeder Marker
hat_marke() { # <pfad...>: nur das Zufallswort
  [ -n "$(sudo grep -rlaF -f "$T/marke" "$@" 2>/dev/null | sed -n 1p)" ]
}
# Postgres legt die WAL gepackt ab (`archive_command`), ein einfaches grep sieht
# darin nichts. Nennt jede gepackte Datei, in der ein Marker steht.
finde_gepackt() { # <musterdatei> <pfad...>
  local muster="$1"; shift
  # shellcheck disable=SC2016
  sudo find "$@" -type f -name '*.gz' -exec sh -c \
    'm="$1"; shift; for d; do gzip -dc "$d" 2>/dev/null | grep -aF -f "$m" >/dev/null && echo "$d"; done' sh "$muster" {} + 2>/dev/null
}
wal_hat_marke() { [ -n "$(finde_gepackt "$T/marke" "$(ordner_von arasul-wal)")" ]; }
person_und_app() { # hinterlaesst beides in der Datenbank und die App als Image
  local schluessel
  ruf POST /api/benutzer "$(jq -cn --arg m "$MARKE" '{vorname: "Mia", nachname: $m, email: "mia.muster@example.org"}')"
  pruefe "eine Person ist angelegt" "$(ja grep -q '^20[01]$' <<<"$CODE")" "HTTP $CODE"
  rm -rf "$T/paket"; cp -R "$PROBE_APP" "$T/paket"
  printf '\n// %s\n' "$MARKE" >> "$T/paket/backend/server.js"
  node "$GERAET/scripts/test/nachweis-stempeln.mjs" "$T/paket" >/dev/null
  tar czf "$T/paket.tgz" -C "$T/paket" .
  ruf POST /api/v1/external/api-keys '{"name":"Abnahme Weitergabe","allowed_endpoints":["app:deploy"]}'
  schluessel="$(feld .api_key)"
  CODE="$(curl -sk -o "$T/rumpf" -w '%{http_code}' --max-time 600 -H "x-api-key: $schluessel" \
    -F "paket=@$T/paket.tgz" "$BASIS/api/v1/external/apps")"
  pruefe "eine App ist eingespielt und gebaut" "$(ja [ "$CODE" = 201 ])" "HTTP $CODE $(feld .error.message)"
}
abdruck() { # was kein kleinerer Weg anfassen darf, mit Pruefsumme
  (cd "$GERAET" && sudo find "$DATEI" data/backups config/traefik/certs config/secrets/backup_encryption_key \
    -type f ! -name '*.json' ! -name '*.log' ! -path '*/locks/*' ! -path '*/tmp/*' -print0 | sudo xargs -0 sha256sum)
}
unberuehrt() { # <Beschriftung>
  pruefe "$1: Firmenordner, Sicherungen, Zugang ausser Haus, Zertifikate unveraendert" \
    "$(cd "$GERAET" && ja sudo sha256sum --status -c "$T/abdruck")" "$(wc -l < "$T/abdruck") Dateien"
  pruefe "  die WAL tragen den Marker noch" "$(ja wal_hat_marke)"
  pruefe "  der Terminal-Nutzer ist da" "$(ja sudo test -f /home/ara-7/notiz.txt)"
}
nennt_bleibt() { # <Beschriftung>: aus $T/rumpf
  local wort fehlt=''
  for wort in Firmenordner Sicherungen WAL 'Ziel außer Haus' Zertifikate Datenträgern; do
    jq -r '.bleibt[]?' "$T/rumpf" | grep -F "$wort" >/dev/null || fehlt="$fehlt $wort"
  done
  pruefe "$1 nennt, was liegen bleibt" "$(ja [ -z "$fehlt" ])" "${fehlt:+es fehlt:$fehlt}"
}
kopien() { # Pruefsummen der Kopien ausserhalb
  sudo find "$STICK" "$ABLAGE" -type f ! -path '*/locks/*' -print0 | sort -z | sudo xargs -0 sha256sum
}

# =============================================================================
touch "$T/beginn"
abschnitt "0. Der Rechner, ein Datentraeger, ein Ziel ausser Haus"
pruefe "x86_64, UID 1000" "$(ja [ "$(uname -m) $(id -u)" = 'x86_64 1000' ])"
(cd "$IMAGES" && exec python3 -u -m http.server 8099 --bind 127.0.0.1) > "$T/web.log" 2>&1 &
WEB_PID=$!
# Ein eigenes Dateisystem an der Stelle des Sticks: mehr fragt die Sicherung nicht.
sudo mkdir -p "$STICK" && sudo mount -t tmpfs -o size=1g,mode=0755 stick "$STICK"
pruefe "ein Datentraeger haengt unter $STICK" "$(ja mountpoint "$STICK")"
ADRESSE="$(ip -4 route get 1.1.1.1 | sed -n 's/.* src \([0-9.]*\).*/\1/p')"
GEHEIM="geheim$(openssl rand -hex 12)"
sudo mkdir -p "$ABLAGE/ablage" /etc/fremdes-ziel /run/sshd
sudo useradd -M -d / -s /usr/sbin/nologin ablage
printf 'ablage:%s\n' "$GEHEIM" | sudo chpasswd
sudo chown ablage: "$ABLAGE/ablage"
sudo ssh-keygen -q -t ed25519 -N '' -f /etc/fremdes-ziel/host
sudo tee /etc/fremdes-ziel/sshd_config >/dev/null <<CFG
Port 2299
HostKey /etc/fremdes-ziel/host
PidFile /run/fremdes-ziel.pid
PasswordAuthentication yes
KbdInteractiveAuthentication no
UsePAM no
AllowUsers ablage
Subsystem sftp internal-sftp
ChrootDirectory $ABLAGE
ForceCommand internal-sftp
CFG
sudo /usr/sbin/sshd -f /etc/fremdes-ziel/sshd_config
sleep 2
pruefe "das Ziel hoert auf $ADRESSE:2299" "$(ja timeout 5 bash -c "</dev/tcp/$ADRESSE/2299")"
[ "$rot" -eq 0 ] || ende

abschnitt "1. Ein benutztes Geraet"
tar xzf "$PAKETE"/arasul-*.tar.gz -C "$GERAET" --strip-components=1
PW=ErsterBesitzer2027x
installieren "$PW"
printf '%s\n' "$MARKE" > "$T/marke"
{
  cat "$T/marke"
  sed -n 's/^\(POSTGRES_PASSWORD\|JWT_SECRET\)=//p' "$GERAET/.env" | tr -d "\"'"
  sudo cat "$GERAET/config/secrets/backup_encryption_key"
  echo
  # Je privatem Schluessel eine Zeile aus der Mitte.
  sudo find "$GERAET/config/traefik/certs" -name '*.key' -exec sed -n 3p {} \;
} | awk 'length($0) >= 16' | sort -u > "$T/muster"
pruefe "Marker: das Zufallswort und Geheimnisse der Installation" \
  "$(ja [ "$(wc -l < "$T/muster")" -ge 3 ])" "$(wc -l < "$T/muster")"
person_und_app
sudo mkdir -p "$(dirname "$GERAET/$DATEI")"
# shellcheck disable=SC2024
sudo tee "$GERAET/$DATEI" < "$T/marke" >/dev/null
if ! { sudo "$GERAET/scripts/terminal/einrichten.sh" && sudo "$GERAET/scripts/terminal/nutzer.sh" anlegen ara-7; } > "$T/terminal.log" 2>&1; then
  cat "$T/terminal.log"
fi
# shellcheck disable=SC2024
sudo tee /home/ara-7/notiz.txt < "$T/marke" >/dev/null
# Ein Volume mit Modellen; die Installation ohne lokale KI legt keines an.
docker volume create arasul-platform_arasul-llm-models >/dev/null
sudo touch "$(ordner_von arasul-llm-models)/modell"

ziel() { # [fingerabdruck]
  jq -cn --arg h "$ADRESSE" --arg g "$GEHEIM" --arg f "${1:-}" \
    '{art: "sftp", host: $h, port: 2299, benutzer: "ablage", pfad: "ablage", passwort: $g, fingerabdruck: $f}'
}
ruf POST /api/backup/ziel/pruefen "$(ziel | jq -c '{ziel: .}')"
FINGER="$(feld .data.fingerabdruck)"
ruf PUT /api/backup/ziel "$(ziel "$FINGER" | jq -c --arg p "$PW" '{ziel: ., passwort: $p}')"
pruefe "das Ziel ausser Haus ist eingetragen" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE $(feld .error.message)"
docker exec postgres-db psql -U arasul -d arasul_db -qtA -c 'SELECT pg_switch_wal()' >/dev/null
docker exec backup-service /usr/local/bin/backup.sh > "$T/backup.log" 2>&1
RC=$?
[ "$RC" = 0 ] || tail -20 "$T/backup.log"
pruefe "die Sicherung laeuft durch" "$(ja [ "$RC" = 0 ])" "Rueckgabe $RC"
frist=$((SECONDS + 240)); uebertragen=nein
while [ "$SECONDS" -lt "$frist" ]; do
  ruf GET /api/backup/status
  [ "$(feld .data.ziel.status)" = ok ] && { uebertragen=ja; break; }
  sleep 3
done
pruefe "  und uebertraegt ausser Haus" "$uebertragen" "$(feld .data.ziel.status)"
pruefe "  und liegt auf dem Datentraeger" \
  "$(ja [ -n "$(sudo find "$STICK/arasul-sicherung" -type f 2>/dev/null | sed -n 1p)" ])"
[ "$rot" -eq 0 ] || ende

echo "-- dieselbe Suche, die nachher nichts finden darf, findet vorher jeden Marker"
WURZEL_DOCKER="$(docker info -f '{{.DockerRootDir}}')"
pruefe "in der Datenbank" "$(ja hat_marke "$(ordner_von arasul-postgres)")"
pruefe "in den Aenderungsprotokollen (WAL)" "$(ja wal_hat_marke)"
pruefe "im Firmenordner" "$(ja hat_marke "$GERAET/data/firmenordner")"
pruefe "beim Terminal-Nutzer" "$(ja hat_marke /home/ara-7)"
pruefe "im Image der App" "$(ja hat_marke --exclude-dir=volumes "$WURZEL_DOCKER" /var/lib/containerd)"
pruefe "die Geheimnisse in der Installation" "$(ja [ "$(finde "$GERAET/.env" "$GERAET/config" | wc -l)" -ge 3 ])"
pruefe "die Suche ueber die ganze Platte sieht Marker ausserhalb des Geraeteordners" \
  "$(ja [ "$(sudo find / -xdev -type f -cnewer "$T/beginn" ! -path "$GERAET/*" -print0 2>/dev/null |
    sudo xargs -0 -r grep -laF -f "$T/muster" 2>/dev/null | wc -l)" -ge 3 ])"
pruefe "der Zugang zum Ziel liegt am Geraet" "$(ja sudo test -s "$GERAET/data/backups/ausser-haus/ziel.enc")"
[ "$rot" -eq 0 ] || ende

abschnitt "2. Gegenprobe: die kleineren Wege fassen nichts davon an"
abdruck > "$T/abdruck"
ruf GET '/api/werksreset/vorschau?stufe=inhalte'
NAME="$(feld .geraetename)"
nennt_bleibt "Vorschau Inhalte"
ruf POST /api/werksreset "$(jq -cn --arg n "$NAME" '{stufe: "inhalte", bestaetigung: $n}')"
pruefe "Inhalte zurueckgesetzt" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE $(feld .error.message)"
nennt_bleibt "  der Bericht"
unberuehrt "Inhalte"
ruf GET '/api/werksreset/vorschau?stufe=auslieferung'
nennt_bleibt "Vorschau Auslieferungszustand"
ruf POST /api/werksreset "$(jq -cn --arg n "$NAME" '{stufe: "auslieferung", bestaetigung: $n}')"
pruefe "Auslieferungszustand hergestellt" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE $(feld .error.message)"
nennt_bleibt "  der Bericht"
unberuehrt "Auslieferungszustand"
TOK=''
PW=ZweiterAdmin2027y
ruf POST /api/auth/setup "$(jq -cn --arg p "$PW" '{username: "admin", password: $p}')"
anmelden "$PW" && ok=ja || ok=nein
pruefe "danach laeuft die Ersteinrichtung" "$ok" "HTTP $CODE"
person_und_app
[ "$rot" -eq 0 ] || ende

abschnitt "3. Ohne richtigen Namen und Passwort passiert nichts"
ruf GET /api/werksreset/weitergabe
NAME="$(feld .geraetename)"
pruefe "der Weg ist hier moeglich" "$(ja [ "$(feld .moeglich)" = true ])" "$(feld .grund)"
pruefe "  und nennt die Kopien ausserhalb" "$(ja grep -q 'Datenträgern und am Ziel' "$T/rumpf")"
auftrag() { # <name> <passwort>
  jq -cn --arg n "$1" --arg p "$2" '{bestaetigung: $n, passwort: $p, kopienVerstanden: true}'
}
ruf POST /api/werksreset/weitergabe "$(auftrag "falsch-$NAME" "$PW")"
pruefe "falscher Name: abgelehnt" "$(ja [ "$CODE" = 400 ])" "HTTP $CODE"
ruf POST /api/werksreset/weitergabe "$(auftrag "$NAME" "falsch$PW")"
pruefe "falsches Passwort: abgelehnt" "$(ja grep -q '^40[0-9]$' <<<"$CODE")" "HTTP $CODE"
ruf POST /api/werksreset/weitergabe/stand "{\"kennung\":\"$(printf '0%.0s' {1..64})\"}"
pruefe "eine erfundene Kennung sieht nichts" "$(ja [ "$CODE" = 404 ])" "HTTP $CODE"
unberuehrt "danach"
pruefe "alle Container gesund" "$(alle_gesund)"
kopien > "$T/kopien"
[ "$rot" -eq 0 ] || ende

abschnitt "4. Alles loeschen vor der Weitergabe"
ruf POST /api/werksreset/weitergabe "$(auftrag "$NAME" "$PW")"
KENNUNG="$(feld .kennung)"
pruefe "gestartet" "$(ja [ "$CODE ${#KENNUNG}" = '202 64' ])" "HTTP $CODE $(feld .error.message)"
[ "$rot" -eq 0 ] || ende
TOK=''
GEDULD=10 # wie die Seite im Browser
start=$SECONDS; frist=$((SECONDS + 300)); schritte=0; letzter=''
while [ "$SECONDS" -lt "$frist" ]; do
  ruf POST /api/werksreset/weitergabe/stand "{\"kennung\":\"$KENNUNG\"}"
  if [ "$CODE" = 200 ]; then
    if [ "$(feld .schritt)" != "$letzter" ]; then
      letzter="$(feld .schritt)"; schritte=$((schritte + 1))
      echo "       $((SECONDS - start)) s: $letzter"
    fi
    [ "$(feld .status)" = laeuft ] || break
  else
    echo "       $((SECONDS - start)) s: HTTP $CODE"
  fi
  sleep 1
done
jq -r '.punkte[]? | "       \(if .ok then "weg     " else "NOCH DA " end) \(.was) (\(.gemessen))"' "$T/rumpf"
pruefe "der Bericht kommt im Browser an: alles weg" "$(ja [ "$(feld .status)" = fertig ])" "HTTP $CODE, $schritte Schritte"
pruefe "  er nennt Firmenordner, Sicherungen, WAL, Zugang, Zertifikate" \
  "$(ja [ "$(jq -r '.punkte[]?.was' "$T/rumpf" | grep -cE '^(Firmenordner|Sicherungen auf|Datenbank samt .*WAL|Zugang zum Ziel|Zertifikate)')" = 5 ])"
ruf POST /api/werksreset/weitergabe/abgeholt "{\"kennung\":\"$KENNUNG\"}"
pruefe "  und ist abgeholt" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE"
GEDULD=''
# Der Hilfscontainer geht als Letzter, nach dem Bericht am Geraet.
frist=$((SECONDS + 180))
while [ "$SECONDS" -lt "$frist" ]; do
  [ -z "$(docker ps -aq)" ] && [ -f "$GERAET/WEITERGABE-BERICHT.txt" ] && break
  sleep 2
done
sed 's/^/       /' "$GERAET/WEITERGABE-BERICHT.txt"

abschnitt "5. Nachgesucht"
nachgesucht() {
  local rest
  rest="$(docker ps -a --format '{{.Names}}' | tr '\n' ' ')"
  pruefe "kein Container" "$(ja [ -z "$rest" ])" "$rest"
  rest="$(docker volume ls -q | tr '\n' ' ')"
  pruefe "nur das Volume der Modelle ist noch da" "$(ja [ "$rest" = 'arasul-platform_arasul-llm-models ' ])" "$rest"
  pruefe "  mit Inhalt" "$(ja sudo test -f "$(ordner_von arasul-llm-models)/modell")"
  pruefe "kein Netz der Plattform" \
    "$(ja [ -z "$(docker network ls -q --filter label=com.docker.compose.project=arasul-platform)" ])"
  pruefe "kein Image einer App" "$(ja [ -z "$(docker images -q --filter label=arasul.app)" ])"
  rest="$(cd "$GERAET" && sudo find .env data logs cache updates config/secrets config/traefik/certs \
    config/device config/ssh ! -type d 2>/dev/null | sed -n 1,5p | tr '\n' ' ')"
  pruefe "keine .env, keine Daten, keine Geheimnisse" "$(ja [ -z "$rest" ])" "$rest"
  # Die ganze Platte, aber nur, was seit Beginn dieses Laufs entstand oder sich
  # aenderte: nur dort kann ein Marker stehen, und ctime laesst sich nicht stellen.
  rest="$(sudo find / -xdev -type f -cnewer "$T/beginn" -print0 2>/dev/null |
    sudo xargs -0 -r grep -laF -f "$T/muster" 2>/dev/null | sed -n 1,5p | tr '\n' ' ')"
  rest="$rest$(finde_gepackt "$T/muster" "$GERAET" "$WURZEL_DOCKER" /home | sed -n 1,5p | tr '\n' ' ')"
  pruefe "auf der Platte keiner der $(wc -l < "$T/muster") Marker" "$(ja [ -z "$rest" ])" "$rest"
}
pruefe "der Terminal-Nutzer ist weg" "$(nicht id ara-7)"
pruefe "  samt Ordner" "$(nicht sudo test -e /home/ara-7)"
pruefe "nichts startet die Plattform wieder" "$(nicht test -e /etc/systemd/system/arasul-platform.service)"
nachgesucht
kopien > "$T/kopien.nachher"
pruefe "die Kopien auf dem Datentraeger und am Ziel sind unveraendert" \
  "$(ja cmp "$T/kopien" "$T/kopien.nachher")" "$(wc -l < "$T/kopien") Dateien"
[ "$rot" -eq 0 ] || ende

abschnitt "6. Der naechste Besitzer, und der Weg von Hand"
PW=NaechsterBesitzer2027z
installieren "$PW"
ruf GET /api/benutzer
[ "$CODE" = 200 ] && ok="$(nicht grep -qF -f "$T/marke" "$T/rumpf")" || ok=nein
pruefe "er kennt die Person nicht" "$ok" "HTTP $CODE"
ruf GET /api/backup/status
pruefe "und kein Ziel ausser Haus" "$(ja [ "$(feld .data.ziel.eingerichtet)" = false ])"
person_und_app
# shellcheck disable=SC2024
printf 'nein\n' | sudo bash "$GERAET/scripts/setup/factory-reset.sh" > "$T/hand.log" 2>&1
pruefe "ohne ja bricht das Skript ab, alles laeuft weiter" "$(alle_gesund)"
# shellcheck disable=SC2024
printf 'ja\nohne\nja\n' | sudo bash "$GERAET/scripts/setup/factory-reset.sh" > "$T/hand.log" 2>&1
RC=$?
[ "$RC" = 0 ] || tail -40 "$T/hand.log"
pruefe "von Hand geloescht" "$(ja [ "$RC" = 0 ])" "Rueckgabe $RC"
nachgesucht
ende
