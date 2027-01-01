#!/bin/bash
# =============================================================================
# Die Sicherung ausser Haus, von Server zu Server (J76, 01.01.2027)
# =============================================================================
# Laeuft in der CI (Job "Sicherung ausser Haus") auf einem x86-Laeufer, mit
# fertigen Images, und geht den Weg einer Firma mit einem gemieteten Server:
#
#   1. installieren, eine App mit Daten, ein zweiter Faktor, eine Datei
#   2. ohne Ziel: die Sicherung laeuft wie immer, nichts geht hinaus
#   3. ein Ziel eintragen: pruefen (Hostschluessel, falscher Zugang), behalten,
#      den Schluessel wegschliessen
#   4. die naechtliche Sicherung (`backup.sh`) uebertraegt; am Ziel steht nur
#      Chiffrat, und Zugang und Schluessel stehen in keinem Protokoll
#   5. das Ziel faellt aus: die Sicherung am Geraet gelingt, der Admin sieht es
#   6. der Server ist weg, mit allem; ein neuer wird installiert
#   7. mit Ziel, Zugang und Schluessel kommt der Stand zurueck: Anmeldung mit dem
#      alten Passwort und dem alten zweiten Faktor, App, Daten, Datei
#
# DAS ZIEL steht auf demselben Laeufer, aber ausserhalb der Plattform: ein
# eigener sshd (eingesperrt auf SFTP) oder versitygw als S3 ueber TLS, erreicht
# ueber die Adresse des Rechners. Kein Konto, kein fremder Server.
#
# Aufruf, als UID 1000 mit Docker und sudo:
#   WEGWERF_RECHNER=ja ART=sftp|s3 [VERSITYGW=<programm>] ausser-haus-abnahme.sh \
#     <ordner mit arasul-*.tar.gz> <ordner der images> <ordner fuers geraet> <tests/probe-daten>
#
# NUR AUF EINEM WEGWERF-RECHNER: das Skript loescht dort ALLE Container,
# Volumes und Images.
# =============================================================================
set -uo pipefail
PAKETE="$(realpath "${1:?Ordner mit dem Artefakt fehlt}")"
IMAGES="$(realpath "${2:?Ordner der Images fehlt}")"
ORT="$(realpath "${3:?Ordner fuer das Geraet fehlt}")"
PROBE_APP="$(realpath "${4:?Pfad zu tests/probe-daten fehlt}")"
ART="${ART:?ART=sftp oder ART=s3}"
[ "${WEGWERF_RECHNER:-}" = ja ] || { echo "Nur auf einem Wegwerf-Rechner (WEGWERF_RECHNER=ja)." >&2; exit 2; }
if [ -n "$(docker ps -aq)" ]; then echo "Hier laufen schon Container. Abbruch." >&2; exit 2; fi
[ "$ART" = sftp ] || [ -x "${VERSITYGW:-}" ] || { echo "VERSITYGW fehlt." >&2; exit 2; }

rot=0
pruefe() { # <Beschriftung> <ja|nein> [Hinweis]
  if [ "$2" = ja ]; then printf 'gruen  %s%s\n' "$1" "${3:+  ($3)}"
  else rot=$((rot + 1)); printf 'ROT    %s%s\n' "$1" "${3:+  ($3)}"; fi
}
ja() { if "$@" >/dev/null 2>&1; then echo ja; else echo nein; fi; }
nicht() { if "$@" >/dev/null 2>&1; then echo nein; else echo ja; fi; }
abschnitt() { printf '\n== %s ==\n' "$1"; }

T="$(mktemp -d)"
WEB_PID=''
aufraeumen() {
  [ -z "$WEB_PID" ] || kill "$WEB_PID" 2>/dev/null
  ziel_aus
  rm -rf "$T"
}
trap aufraeumen EXIT
ende() {
  echo
  if [ "$rot" -ne 0 ]; then
    docker logs --tail 60 backup-service 2>&1
    echo "Sicherung ausser Haus (${ART}): ROT, ${rot} Pruefung(en)."; exit 1
  fi
  echo "Sicherung ausser Haus (${ART}): GRUEN"; exit 0
}

# --- Fragen an das Geraet -----------------------------------------------------------
BASIS=https://localhost
TOK=''; CODE=''
feld() { jq -r "$1 // empty" "$T/rumpf" 2>/dev/null; }
ruf() { # <verb> <pfad> [leib]: setzt $CODE, der Rumpf liegt in $T/rumpf
  local -a mehr=()
  # Der Leib ueber stdin: Passwoerter stehen in keiner Prozessliste.
  [ -n "${3:-}" ] && mehr=(-H 'content-type: application/json' --data-binary @-)
  CODE="$(printf '%s' "${3:-}" | curl -sk -o "$T/rumpf" -w '%{http_code}' --max-time 1500 -X "$1" \
    -H "authorization: Bearer $TOK" "${mehr[@]}" "$BASIS$2")"
}
einmalcode() { # <geheimnis>
  python3 - "$1" <<'PY'
import base64, hashlib, hmac, struct, sys, time
g = sys.argv[1].replace(' ', '')
h = hmac.new(base64.b32decode(g + '=' * (-len(g) % 8)), struct.pack('>Q', int(time.time()) // 30), hashlib.sha1).digest()
o = h[-1] & 15
print('%06d' % ((struct.unpack('>I', h[o:o + 4])[0] & 0x7fffffff) % 10**6))
PY
}
SCHRITT=0
frischer_code() { # setzt $EINMAL: jeder Code gilt einmal, also bis zum naechsten warten
  while [ "$(($(date +%s) / 30))" -le "$SCHRITT" ]; do sleep 1; done
  SCHRITT="$(($(date +%s) / 30))"
  EINMAL="$(einmalcode "$FAKTOR")"
}
anmelden() { # <passwort> [einmalcode]
  TOK=''
  ruf POST /api/auth/login "$(jq -cn --arg p "$1" --arg e "${2:-}" \
    '{username: "admin", password: $p} + (if $e == "" then {} else {einmalcode: $e} end)')"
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
    sleep 5
  done
}
eintraege() { # wartet, bis die App antwortet, und nennt ihre Eintraege
  local frist=$((SECONDS + 180))
  while [ "$SECONDS" -lt "$frist" ]; do
    ruf GET /apps/probe-daten/api/eintraege
    [ "$CODE" = 200 ] && { jq -r '.eintraege | join(" ")' "$T/rumpf"; return; }
    sleep 3
  done
  echo "HTTP $CODE"
}
stand_des_ziels() { ruf GET /api/backup/status; jq -c '.data.ziel' "$T/rumpf" > "$T/ziel.json"; }
z() { jq -r "$1 // empty" "$T/ziel.json"; }
uebertragen_bis() { # <ok|fehler> <seit, Sekunden>: wartet auf das Ende einer Uebertragung, die danach endete
  local frist=$((SECONDS + 300)) zeit
  while [ "$SECONDS" -lt "$frist" ]; do
    stand_des_ziels
    if [ "$1" = ok ]; then zeit="$(z .letzte.zeitpunkt)"; else zeit="$(z .fehler.zeitpunkt)"; fi
    [ "$(z .status)" = "$1" ] && [ "$(date -d "${zeit:-1970-01-01}" +%s)" -ge "$2" ] && return 0
    sleep 3
  done
  return 1
}
installieren() { # <ordnername> <passwort>
  local rc
  mkdir -p "$ORT/$1"
  tar xzf "$PAKETE"/arasul-*.tar.gz -C "$ORT/$1" --strip-components=1
  GERAET="$ORT/$1"
  (cd "$GERAET" && ./install.sh --ohne-lokale-ki --ssh-behalten --passwort "$2" </dev/null) > "$T/install.log" 2>&1
  rc=$?
  [ "$rc" = 0 ] || tail -60 "$T/install.log"
  pruefe "installiert" "$(ja [ "$rc" = 0 ])" "Rueckgabe $rc"
  pruefe "alle Container gesund" "$(alle_gesund)"
  anmelden "$2" && ok=ja || ok=nein
  pruefe "Anmeldung mit dem Startpasswort" "$ok" "HTTP $CODE"
  [ "$rot" -eq 0 ] || ende
}
nachts() { # dasselbe Skript wie in der Nacht
  SEIT="$(date +%s)"
  docker exec backup-service /usr/local/bin/backup.sh > "$T/backup.log" 2>&1
  RC=$?
  [ "$RC" = 0 ] || tail -20 "$T/backup.log"
}

# --- Das Ziel -------------------------------------------------------------------------
ADRESSE="$(ip -4 route get 1.1.1.1 | sed -n 's/.* src \([0-9.]*\).*/\1/p')"
ABLAGE=/srv/fremdes-ziel
GEHEIM="geheim$(openssl rand -hex 12)"
ziel_vorbereiten() {
  sudo mkdir -p "$ABLAGE/ablage" /etc/fremdes-ziel
  if [ "$ART" = sftp ]; then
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
  else
    openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=fremdes-ziel \
      -addext "subjectAltName=IP:$ADRESSE" -keyout "$T/s3.key" -out "$T/s3.crt" 2>/dev/null
  fi
}
ziel_an() {
  if [ "$ART" = sftp ]; then
    sudo mkdir -p /run/sshd
    sudo /usr/sbin/sshd -f /etc/fremdes-ziel/sshd_config
  else
    # shellcheck disable=SC2024
    sudo env ROOT_ACCESS_KEY=probe-zugang ROOT_SECRET_KEY="$GEHEIM" \
      sh -c 'echo $$ > /run/fremdes-ziel.pid; exec "$@"' sh \
      "$VERSITYGW" --port ":2299" --cert "$T/s3.crt" --key "$T/s3.key" posix "$ABLAGE" > "$T/s3.log" 2>&1 &
  fi
  sleep 3
}
ziel_aus() {
  local pid
  pid="$(sudo cat /run/fremdes-ziel.pid 2>/dev/null)" || return 0
  [ -z "$pid" ] || sudo kill "$pid" 2>/dev/null
  sudo rm -f /run/fremdes-ziel.pid
  sleep 1
}
# Das Zertifikat des Testziels kennt sonst niemand; ein echter Anbieter hat ein
# oeffentliches.
ca_bekannt_machen() {
  [ "$ART" = s3 ] || return 0
  docker exec -i -u 0 backup-service sh -c 'cat >> /etc/ssl/certs/ca-certificates.crt' < "$T/s3.crt"
}
ziel_angaben() { # <geheimnis> [fingerabdruck]: das Ziel als JSON
  if [ "$ART" = sftp ]; then
    jq -cn --arg h "$ADRESSE" --arg g "$1" --arg f "${2:-}" \
      '{art: "sftp", host: $h, port: 2299, benutzer: "ablage", pfad: "ablage", passwort: $g, fingerabdruck: $f}'
  else
    jq -cn --arg e "https://$ADRESSE:2299" --arg g "$1" \
      '{art: "s3", endpunkt: $e, bucket: "ablage", zugangs_id: "probe-zugang", geheimnis: $g}'
  fi
}
ziel_pruefen() { ruf POST /api/backup/ziel/pruefen "$(ziel_angaben "$@" | jq -c '{ziel: .}')"; }
ziel_eintragen() { # <passwort des Admins>: pruefen und behalten, wie in der Oberflaeche
  FINGER=''
  if [ "$ART" = sftp ]; then
    ziel_pruefen "$GEHEIM"
    FINGER="$(feld .data.fingerabdruck)"
    pruefe "erst wird der Hostschluessel gezeigt, und es ist der des Ziels" \
      "$(ja [ "$(feld .data.art) $FINGER" = "hostschluessel_bestaetigen $(sudo ssh-keygen -lf /etc/fremdes-ziel/host.pub | awk '{print $2}')" ])" "$FINGER"
  fi
  ziel_pruefen "$GEHEIM" "$FINGER"
  pruefe "die Verbindung steht" "$(ja [ "$(feld .data.erfolg)" = true ])" "HTTP $CODE $(feld .data.art)"
  ruf PUT /api/backup/ziel "$(ziel_angaben "$GEHEIM" "$FINGER" | jq -c --arg p "$1" '{ziel: ., passwort: $p}')"
  pruefe "das Ziel ist eingetragen" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE $(feld .error.message)"
  pruefe "  die Antwort nennt den Zugang nicht" "$(nicht grep -qF "$GEHEIM" "$T/rumpf")"
}

# =============================================================================
abschnitt "0. Der Rechner und das Ziel"
pruefe "x86_64, UID 1000" "$(ja [ "$(uname -m) $(id -u)" = 'x86_64 1000' ])"
(cd "$IMAGES" && exec python3 -u -m http.server 8099 --bind 127.0.0.1) > "$T/web.log" 2>&1 &
WEB_PID=$!
ziel_vorbereiten
ziel_an
pruefe "das Ziel ($ART) hoert auf $ADRESSE:2299" "$(ja timeout 5 bash -c "</dev/tcp/$ADRESSE/2299")"
[ "$rot" -eq 0 ] || ende

abschnitt "1. Der erste Server"
ALT_PW=ErsterServer2027x
installieren erster "$ALT_PW"
cp -R "$PROBE_APP" "$T/paket"
node "$GERAET/scripts/test/nachweis-stempeln.mjs" "$T/paket"
tar czf "$T/paket.tgz" -C "$T/paket" .
ruf POST /api/v1/external/api-keys '{"name":"Abnahme ausser Haus","allowed_endpoints":["app:deploy"]}'
SCHLUESSEL="$(feld .api_key)"
CODE="$(curl -sk -o "$T/rumpf" -w '%{http_code}' --max-time 600 -H "x-api-key: $SCHLUESSEL" \
  -F "paket=@$T/paket.tgz" "$BASIS/api/v1/external/apps")"
pruefe "App in den Teststand" "$(ja [ "$CODE" = 201 ])" "HTTP $CODE $(feld .error.message)"
CODE="$(curl -sk -o "$T/rumpf" -w '%{http_code}' --max-time 300 -X POST -H "x-api-key: $SCHLUESSEL" \
  -H 'content-type: application/json' -d '{"ziel":"live"}' "$BASIS/api/v1/external/apps/probe-daten/schalten")"
pruefe "App live" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE $(feld .error.message)"
ruf GET /api/benutzer
ruf POST /api/freigaben "{\"app_id\":\"probe-daten\",\"benutzer_id\":$(feld '.data[0].id')}"
eintraege >/dev/null
MARKE="eintrag$(openssl rand -hex 6)"
ruf POST "/apps/probe-daten/api/eintrag?text=$MARKE-a"
pruefe "die App hat Daten" "$(ja [ "$(eintraege)" = "$MARKE-a" ])" "$(eintraege)"
ruf POST /api/auth/zweiter-faktor/einrichten "{\"passwort\":\"$ALT_PW\"}"
FAKTOR="$(feld .data.geheimnis)"
frischer_code
ruf POST /api/auth/zweiter-faktor/aktivieren "{\"einmalcode\":\"$EINMAL\"}"
pruefe "zweiter Faktor an" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE"
DATEI=data/firmenordner/ablage/posix/projects/abnahme/vertrag.txt
sudo mkdir -p "$(dirname "$GERAET/$DATEI")"
echo "$MARKE" | sudo tee "$GERAET/$DATEI" >/dev/null
[ "$rot" -eq 0 ] || ende

abschnitt "2. Ohne Ziel bleibt alles wie bisher"
nachts
pruefe "die Sicherung laeuft durch" "$(ja [ "$RC" = 0 ])" "Rueckgabe $RC"
stand_des_ziels
pruefe "es ist kein Ziel eingerichtet" "$(ja [ "$(jq -c . "$T/ziel.json")" = '{"eingerichtet":false}' ])" "$(cat "$T/ziel.json")"
pruefe "es entstand kein Bericht dazu" "$(nicht docker exec backup-service test -e /backups/ziel_bericht.json)"
pruefe "am Ziel liegt nichts" "$(ja [ -z "$(sudo find "$ABLAGE" -type f)" ])"

abschnitt "3. Ein Ziel eintragen"
ca_bekannt_machen
SEIT="$(date +%s)"
ziel_eintragen "$ALT_PW"
ruf POST /api/backup/ziel/schluessel "{\"passwort\":\"$ALT_PW\"}"
NOTIERT="$(feld .data.code)"
pruefe "der Schluessel wird zum Wegschliessen gezeigt" "$(ja [ "${#NOTIERT}" -ge 32 ])" "${#NOTIERT} Zeichen"
ruf POST /api/backup/ziel/schluessel/bestaetigt '{}'
ruf POST /api/backup/ziel/schluessel "{\"passwort\":\"$ALT_PW\"}"
pruefe "  und danach nicht noch einmal" "$(ja [ "$CODE" = 409 ])" "HTTP $CODE"
uebertragen_bis ok "$SEIT" && ok=ja || ok=nein
pruefe "der vorhandene Stand ist gleich uebertragen" "$ok" "$(cat "$T/ziel.json")"
ziel_pruefen "falsch$GEHEIM" "$FINGER"
pruefe "ein falscher Zugang faellt beim Pruefen auf" "$(ja [ "$(feld .data.art)" = anmeldung ])" "$(feld .data.art)"
[ "$rot" -eq 0 ] || ende

abschnitt "4. Die Nacht uebertraegt"
ruf POST "/apps/probe-daten/api/eintrag?text=$MARKE-b"
nachts
pruefe "die Sicherung laeuft durch" "$(ja [ "$RC" = 0 ])" "Rueckgabe $RC"
uebertragen_bis ok "$SEIT" && ok=ja || ok=nein
pruefe "der neue Stand liegt am Ziel" "$ok" "$(cat "$T/ziel.json")"
pruefe "  es sind zwei" "$(ja [ "$(z .staende)" = 2 ])" "$(z .staende)"
pruefe "am Ziel steht nur Chiffrat" \
  "$([ -n "$(sudo find "$ABLAGE" -type f)" ] && ! sudo grep -rqE "$MARKE|probe-daten|arasul_db" "$ABLAGE" && echo ja || echo nein)" \
  "$(sudo find "$ABLAGE" -type f | wc -l) Dateien"

abschnitt "5. Das Ziel faellt aus"
ausfall() { # <Beschriftung> <art>
  nachts
  pruefe "$1: die Sicherung am Geraet gelingt" "$(ja [ "$RC" = 0 ])" "Rueckgabe $RC"
  uebertragen_bis fehler "$SEIT" && ok=ja || ok=nein
  pruefe "  der Admin sieht, was fehlt" "$([ "$ok" = ja ] && [ "$(z .fehler.art)" = "$2" ] && echo ja || echo nein)" "$(z .fehler.text)"
  pruefe "  und wann zuletzt etwas ankam" "$(ja [ -n "$(z .letzte.zeitpunkt)" ])" "$(z .letzte.zeitpunkt)"
}
ziel_aus
ausfall "Ziel weg" nicht_erreichbar
# Der Waechter sieht alle fuenf Minuten nach und einmal beim Start.
docker restart dashboard-backend >/dev/null
pruefe "das Backend ist wieder gesund" "$(alle_gesund)"
meldungen="$(docker exec postgres-db psql -U arasul -d arasul_db -tA -c \
  "SELECT count(*) FROM notification_events WHERE metadata->>'ziel' LIKE 'fehler:%' AND severity = 'critical'" 2>&1)"
pruefe "  und er bekommt eine Meldung" "$(ja [ "$meldungen" = 1 ])" "$meldungen"
if [ "$ART" = sftp ]; then
  sudo mv /etc/fremdes-ziel/host /etc/fremdes-ziel/host.echt
  sudo ssh-keygen -q -t ed25519 -N '' -f /etc/fremdes-ziel/host
  ziel_an
  ausfall "ein fremder Server meldet sich" hostschluessel
  ziel_aus
  sudo mv /etc/fremdes-ziel/host.echt /etc/fremdes-ziel/host
  sudo sh -c 'ssh-keygen -y -f /etc/fremdes-ziel/host > /etc/fremdes-ziel/host.pub'
fi
ziel_an
SEIT="$(date +%s)"
ruf POST /api/backup/ziel/uebertragen '{}'
uebertragen_bis ok "$SEIT" && ok=ja || ok=nein
pruefe "ist es wieder da, geht es weiter" "$ok" "HTTP $CODE $(cat "$T/ziel.json")"
VOR_ENDE="$(z .staende)"
docker ps -aq | xargs -n1 docker logs > "$T/protokolle" 2>&1
docker exec dashboard-backend sh -c 'cat /arasul/logs/*.log 2>/dev/null' >> "$T/protokolle"
# shellcheck disable=SC2024
sudo cat "$GERAET/data/backups/ziel_bericht.json" "$GERAET/data/backups/ziel_staende.json" "$GERAET/data/backups/backup_report.json" >> "$T/protokolle"
docker exec postgres-db pg_dump -U arasul arasul_db >> "$T/protokolle" 2>&1
pruefe "Zugang und Schluessel stehen in keinem Protokoll und nicht in der Datenbank" \
  "$(nicht grep -qF -e "$GEHEIM" -e "$NOTIERT" -e "${NOTIERT//-/}" "$T/protokolle")" "$(wc -l < "$T/protokolle") Zeilen"
[ "$rot" -eq 0 ] || ende

abschnitt "6. Der Server ist weg, ein neuer steht da"
(cd "$GERAET" && docker compose down -v --remove-orphans) >/dev/null 2>&1
docker ps -aq | xargs -r docker rm -f >/dev/null
docker system prune -af --volumes >/dev/null
docker volume ls -q | xargs -r docker volume rm >/dev/null
sudo systemctl disable arasul-platform.service >/dev/null 2>&1
sudo rm -rf "${ORT:?}/erster"
TOK=''; SCHLUESSEL=''
pruefe "nichts ist uebrig" "$(ja [ -z "$(docker ps -aq)$(docker volume ls -q)$(docker images -q)$(ls "$ORT")" ])"
NEU_PW=ZweiterServer2027y
installieren zweiter "$NEU_PW"
ruf GET /api/apps
pruefe "er kennt die App nicht" "$(nicht grep -q probe-daten "$T/rumpf")"
ca_bekannt_machen

abschnitt "7. Zurueck, nur mit Ziel, Zugang und Schluessel"
ziel_eintragen "$NEU_PW"
ruf POST /api/backup/ziel/staende '{"wiederherstellungscode":"AAAA-BBBB-CCCC"}'
pruefe "ein falscher Schluessel oeffnet nichts" "$(ja [ "$CODE $(feld .error.details.art)" = '409 code_passt_nicht' ])" "HTTP $CODE $(feld .error.message)"
ruf POST /api/backup/ziel/staende "{\"wiederherstellungscode\":\"$NOTIERT\"}"
pruefe "mit dem notierten stehen die Staende da" "$(ja [ "$(feld '.data | length')" = "$VOR_ENDE" ])" "HTTP $CODE, $(feld '.data | length') von $VOR_ENDE"
STAND="$(feld '.data | max_by(.zeitpunkt) | .id')"
ruf POST /api/backup/wiederherstellung "$(jq -cn --arg s "$STAND" --arg c "$NOTIERT" --arg p "$NEU_PW" \
  '{stand: $s, quelle: "ziel", wiederherstellungscode: $c, passwort: $p, bestaetigung: "wiederherstellen"}')"
pruefe "zurueckgeholt, die App laeuft" "$(ja [ "$CODE $(feld .data.erfolg)" = '200 true' ])" "HTTP $CODE $(feld .error.message)"
[ "$CODE" = 200 ] || feld .data.ausgabe | tail -30
anmelden "$NEU_PW" && ok=nein || ok=ja
pruefe "das Passwort des neuen Servers gilt nicht mehr" "$ok" "HTTP $CODE"
frischer_code
anmelden "$ALT_PW" "$EINMAL" && ok=ja || ok=nein
pruefe "Anmeldung mit dem alten Passwort und dem alten zweiten Faktor" "$ok" "HTTP $CODE $(feld .error.message)"
pruefe "die Daten der App sind da" "$(ja [ "$(eintraege)" = "$MARKE-a $MARKE-b" ])" "$(eintraege)"
pruefe "die Datei im Firmenordner ist da" "$(ja [ "$(sudo cat "$GERAET/$DATEI" 2>/dev/null)" = "$MARKE" ])"
pruefe "alle Container gesund" "$(alle_gesund)"
nachts
pruefe "die naechste Nacht sichert wieder" "$(ja [ "$RC" = 0 ])" "Rueckgabe $RC"
uebertragen_bis ok "$SEIT" && ok=ja || ok=nein
pruefe "  und uebertraegt" "$ok" "$(cat "$T/ziel.json")"
ruf POST /api/backup/ziel/staende "{\"wiederherstellungscode\":\"$NOTIERT\"}"
pruefe "die Staende des ersten Servers liegen unveraendert dort" \
  "$(ja [ "$(feld '.data | length')" = "$VOR_ENDE" ])" "$(feld '.data | length')"
ende
