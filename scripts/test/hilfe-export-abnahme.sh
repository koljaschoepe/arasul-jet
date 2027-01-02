#!/bin/bash
# =============================================================================
# Steht im Export fuer die Hilfe wirklich nichts Vertrauliches? (J85, 02.01.2027)
# =============================================================================
# Laeuft in der CI (Job „Export fuer die Hilfe") auf einem x86-Laeufer mit
# fertigen Images, an einem echten, frisch installierten Geraet:
#
#   1. installieren, dann Marker legen, wo ein Kunde sie hinterliesse: Firma,
#      Person, E-Mail, Anmeldeversuch, App samt Kennung und Lauf, gescheiterte
#      Abfrage, Ereignisse. Dazu die echten Geheimnisse der Installation,
#      Geraetename und Adresse
#   2. GEGENPROBE: jeder Marker steht in den Protokollen oder in der Datenbank,
#      aus denen der Export liest, sonst beweist ein sauberer Export nichts
#   3. vier Wege: Oberflaeche, Skript am Geraet, Skript ohne Verwaltung, Skript
#      ohne Verwaltung, docker-proxy und Datenbank. In keinem steht ein Marker,
#      und brauchbar ist jeder
#
# Ausgegeben wird nie ein Marker, nur seine Art.
#
# Aufruf, als UID 1000 mit Docker und sudo:
#   WEGWERF_RECHNER=ja hilfe-export-abnahme.sh <ordner mit arasul-*.tar.gz> \
#     <ordner der images> <ordner fuers geraet> <tests/probe-daten>
#
# NUR AUF EINEM WEGWERF-RECHNER, nie am Orin.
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
abschnitt() { printf '\n== %s ==\n' "$1"; }
T="$(mktemp -d)"
WEB_PID=''
# shellcheck disable=SC2329
aufraeumen() { [ -z "$WEB_PID" ] || kill "$WEB_PID" 2>/dev/null; rm -rf "$T"; }
trap aufraeumen EXIT
ende() {
  echo
  if [ "$rot" -ne 0 ]; then echo "Export fuer die Hilfe: ROT, ${rot} Pruefung(en)."; exit 1; fi
  echo "Export fuer die Hilfe: GRUEN"; exit 0
}

BASIS=https://localhost
TOK=''; CODE=''
feld() { jq -r "$1 | values" "$T/rumpf" 2>/dev/null; }
ruf() { # <verb> <pfad> [leib]: setzt $CODE, der Rumpf liegt in $T/rumpf
  local -a mehr=()
  [ -n "${3:-}" ] && mehr=(-H 'content-type: application/json' --data-binary @-)
  [ -n "$TOK" ] && mehr+=(-H "authorization: Bearer $TOK")
  CODE="$(printf '%s' "${3:-}" | curl -sk -o "$T/rumpf" -w '%{http_code}' --max-time 120 -X "$1" \
    "${mehr[@]}" "$BASIS$2")"
}
sql() { docker exec -i postgres-db psql -U arasul -d arasul_db -qtA -v ON_ERROR_STOP=1 "$@"; }

abschnitt "1. Ein benutztes Geraet"
pruefe "x86_64, UID 1000" "$(ja [ "$(uname -m) $(id -u)" = 'x86_64 1000' ])"
(cd "$IMAGES" && exec python3 -u -m http.server 8099 --bind 127.0.0.1) > "$T/web.log" 2>&1 &
WEB_PID=$!
tar xzf "$PAKETE"/arasul-*.tar.gz -C "$GERAET" --strip-components=1
PW="Passwort$(openssl rand -hex 8)X"
(cd "$GERAET" && ./install.sh --ohne-lokale-ki --ssh-behalten --passwort "$PW" </dev/null) > "$T/install.log" 2>&1
RC=$?
[ "$RC" = 0 ] || tail -60 "$T/install.log"
pruefe "installiert" "$(ja [ "$RC" = 0 ])" "Rueckgabe $RC"
ruf POST /api/auth/login "$(jq -cn --arg p "$PW" '{username: "admin", password: $p}')"
TOK="$(feld .token)"
pruefe "angemeldet" "$(ja [ -n "$TOK" ])" "HTTP $CODE"
[ "$rot" -eq 0 ] || ende

# Ein Ordner voller Muster: eine Datei je Art, eine Zeile je Marker.
mkdir "$T/m"
Z="$(openssl rand -hex 5)"
FIRMA="Firma$Z"; NACHNAME="Nachname$Z"; VORNAME="Vorname$Z"; MAIL="mail$Z@beispiel$Z.example"
APP="app$Z"; INHALT="Inhalt$Z"; FALSCH="Falschpasswort$Z"; KARTE="sk_live_$Z$Z"
echo "$FIRMA" > "$T/m/firma"
printf '%s\n' "$NACHNAME" "$VORNAME" > "$T/m/name"
printf '%s\n' "$MAIL" "mail$Z" "beispiel$Z" > "$T/m/mail"
echo "$APP" > "$T/m/app"
echo "$INHALT" > "$T/m/inhalt"
printf '%s\n' "$FALSCH" "$PW" > "$T/m/passwort"
echo "$KARTE" > "$T/m/schluessel"
echo "$TOK" > "$T/m/sitzung"
hostname > "$T/m/geraetename"
ip -4 route get 1.1.1.1 | sed -n 's/.* src \([0-9.]*\).*/\1/p' > "$T/m/adresse"
# In den Dateien steht auch Anleitung; ein Geheimnis ist ein langes Wort mit Ziffer.
{
  sed -nE 's/^[A-Z0-9_]*(PASSWORD|PASSWORT|SECRET|TOKEN|KEY|SCHLUESSEL)[A-Z0-9_]*=//p' "$GERAET/.env" | tr -d "\"'"
  sudo find "$GERAET/config/secrets" -type f -exec sh -c 'for d; do head -c 4096 "$d"; echo; done' sh {} +
} | tr -s '[:space:]' '\n' | awk 'length($0) >= 12 && /[0-9]/' | sort -u > "$T/m/geheimnisse"
for art in "$T"/m/*; do
  pruefe "Marker: $(basename "$art")" "$(ja test -s "$art")" "$(wc -l < "$art")"
done

ruf PUT /api/settings/firmenname "$(jq -cn --arg f "$FIRMA" '{firmenname: $f}')"
pruefe "die Firma ist eingetragen" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE"
ruf POST /api/benutzer "$(jq -cn --arg v "$VORNAME" --arg n "$NACHNAME" --arg m "$MAIL" '{vorname: $v, nachname: $n, email: $m}')"
pruefe "eine Person ist angelegt" "$(ja grep -q '^20[01]$' <<<"$CODE")" "HTTP $CODE"
ADMIN_TOK="$TOK"; TOK=''
ruf POST /api/auth/login "$(jq -cn --arg m "$MAIL" --arg p "$FALSCH" '{username: $m, password: $p}')"
pruefe "ihr falsches Passwort wird abgewiesen" "$(ja [ "$CODE" = 401 ])" "HTTP $CODE"
TOK="$ADMIN_TOK"

cp -R "$PROBE_APP" "$T/paket"
jq --arg a "$APP" '.id = $a | .name = $a' "$T/paket/app.json" > "$T/app.json" && mv "$T/app.json" "$T/paket/app.json"
printf '\nconsole.error("%s");\n' "$INHALT" >> "$T/paket/backend/server.js"
node "$GERAET/scripts/test/nachweis-stempeln.mjs" "$T/paket" >/dev/null
tar czf "$T/paket.tgz" -C "$T/paket" .
ruf POST /api/v1/external/api-keys '{"name":"Abnahme","allowed_endpoints":["app:deploy"]}'
feld .api_key >> "$T/m/schluessel"
CODE="$(curl -sk -o "$T/rumpf" -w '%{http_code}' --max-time 600 -H "x-api-key: $(feld .api_key)" \
  -F "paket=@$T/paket.tgz" "$BASIS/api/v1/external/apps")"
pruefe "eine App ist eingespielt" "$(ja [ "$CODE" = 201 ])" "HTTP $CODE $(feld .error.message)"

# Freitext, wo der Betrieb ihn hinschreibt, auch in Spalten, die der Export liest.
sql > "$T/sql.log" 2>&1 <<SQL
INSERT INTO flow_runs (user_id, flow_name, app_id, stand, status, ausloeser, titel, error)
  VALUES ((SELECT min(id) FROM admin_users), '$APP', '$APP', 'test', 'fehler', 'hand', '$INHALT', '$INHALT $MAIL');
INSERT INTO self_healing_events (event_type, severity, description, action_taken, service_name, success)
  VALUES ('$INHALT', 'WARNING', '$INHALT', '$INHALT', '$APP', false);
INSERT INTO update_events (version_from, version_to, status, source, initiated_by, error_message)
  VALUES ('$FIRMA', '$INHALT', '$NACHNAME', 'dashboard', '$MAIL', '$INHALT');
SQL
RC=$?
[ "$RC" = 0 ] || cat "$T/sql.log"
pruefe "Lauf, Ereignis und Aktualisierung mit Freitext" "$(ja [ "$RC" = 0 ])"
# Eine gescheiterte Abfrage schreibt Postgres mit ihren Werten ins Protokoll.
sql -c "SELECT '$INHALT', '$NACHNAME' FROM gibt_es_nicht" >/dev/null 2>&1
# Was ein Dienst im schlimmsten Fall selbst schreibt: alles auf einmal.
# Als der Benutzer des Dienstes, nur der darf an dessen Ausgabe.
for d in node@dashboard-backend postgres@postgres-db; do
  for art in "$T"/m/*; do
    sed 's/^/[dashboard-backend] error: Error generating token: /' "$art"
  done | docker exec -i -u "${d%@*}" "${d#*@}" sh -c 'cat > /proc/1/fd/1'
done
sleep 1

abschnitt "2. Gegenprobe: dort, wo der Export liest, stehen die Marker"
for d in dashboard-backend postgres-db; do docker logs "$d" > "$T/roh-$d" 2>&1; done
docker exec postgres-db pg_dump -U arasul -d arasul_db > "$T/roh-db" 2>/dev/null
for art in "$T"/m/*; do
  fehlt=0
  while IFS= read -r m; do grep -qiF -- "$m" "$T/roh-dashboard-backend" || fehlt=$((fehlt + 1)); done < "$art"
  pruefe "im Protokoll: $(basename "$art")" "$(ja [ "$fehlt" = 0 ])" "$fehlt fehlen"
done
pruefe "die gescheiterte Abfrage samt Werten" "$(ja grep -q "SELECT '$INHALT'" "$T/roh-postgres-db")"
for art in firma name app inhalt; do
  pruefe "in der Datenbank: $art" "$(ja grep -qiFf "$T/m/$art" "$T/roh-db")"
done
[ "$rot" -eq 0 ] || ende

abschnitt "3. Vier Wege, kein Marker"
sauber() { # <Beschriftung> <datei>
  local art
  for art in "$T"/m/*; do
    pruefe "$1: kein Marker der Art $(basename "$art")" \
      "$(if grep -qiFf "$art" "$2"; then echo nein; else echo ja; fi)"
  done
  pruefe "$1: auch kein Bruchstueck des Zufallsworts" "$(if grep -qi "$Z" "$2"; then echo nein; else echo ja; fi)"
  pruefe "$1: keine E-Mail-Adresse, keine Adresse im Netz" \
    "$(if grep -qE '[^ ]@[^ ]|([0-9]{1,3}\.){3}[0-9]{1,3}' "$2"; then echo nein; else echo ja; fi)"
}
zeige() { # <datei>: nur wenn kein Marker darin steht, auch wenn sonst etwas rot ist
  cat "$T"/m/* > "$T/alle"
  if grep -qiFf "$T/alle" "$1"; then echo "       (nicht gezeigt, ein Marker steht darin)"; else sed 's/^/       /' "$1"; fi
}
traegt() { # <Beschriftung> <datei> <text>
  pruefe "$1: nennt: $3" "$(ja grep -qF -- "$3" "$2")"
}
TOK=''
ruf GET /api/ops/hilfe-export
pruefe "ohne Anmeldung gibt es nichts" "$(ja [ "$CODE" = 401 ])" "HTTP $CODE"
TOK="$ADMIN_TOK"
ruf GET /api/ops/hilfe-export
pruefe "Oberflaeche: geliefert" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE"
# Die ganze Antwort, nicht nur die Datei darin.
sauber Oberflaeche "$T/rumpf"
jq -j .data.text "$T/rumpf" > "$T/oberflaeche.txt"
pruefe "Oberflaeche: jeder Teil ist lesbar" "$(if grep -q 'Nicht lesbar\|nicht lesbar' "$T/oberflaeche.txt"; then echo nein; else echo ja; fi)"
for t in 'Fassung: 99.0.0' 'postgres-db: läuft, gesund' 'App 1 (test): läuft' 'Tabelle oder Spalte fehlt' \
  'Error generating token: …' 'Flow-Läufe in 7 Tagen, fehler: 1' ' Apps, davon live ' ' Personen'; do
  traegt Oberflaeche "$T/oberflaeche.txt" "$t"
done
echo "-- die Datei, wie sie ein Administrator sieht"
zeige "$T/oberflaeche.txt"

skript() { # <name>: legt $T/<name>.txt
  rm -rf "$T/aus"
  "$GERAET/scripts/util/export-support-logs.sh" "--output=$T/aus" > "$T/$1.log" 2>&1
  RC=$?
  cat "$T/aus"/arasul-hilfe-*.txt > "$T/$1.txt" 2>/dev/null
  pruefe "$1: geliefert" "$(ja [ "$RC" = 0 ] )" "Rueckgabe $RC"
  [ "$RC" = 0 ] || cat "$T/$1.log"
  pruefe "$1: nur fuer den Benutzer lesbar" "$(ja [ "$(stat -c %a "$T/aus"/arasul-hilfe-*.txt)" = 600 ])"
  sauber "$1" "$T/$1.txt"
}
mkdir -p "$GERAET/data" && touch "$GERAET/data/support-logs-alt.tar.gz"
skript Skript
pruefe "Skript: dieselben Abschnitte wie die Oberflaeche" \
  "$(ja [ "$(grep '^== ' "$T/Skript.txt")" = "$(grep '^== ' "$T/oberflaeche.txt")" ])"
pruefe "Skript: warnt vor Archiven frueherer Fassungen" "$(ja grep -q support-logs-alt "$T/Skript.log")"

# Die Selbstheilung startete sie sonst mitten in der Probe wieder, und der
# Waechter am Rechner die Selbstheilung samt Datenbank. Nacheinander: sie braucht
# zehn Sekunden zum Anhalten und hob in der Zeit das Backend wieder hoch.
sudo systemctl stop deadman-switch.timer docker-watchdog.timer deadman-switch.service docker-watchdog.service
# Der Deadman-Switch zieht beim ersten Lauf `arasul-platform.service` mit (Wants=),
# und deren gestaffelter Start laeuft nach der Installation noch weiter: er hob
# Datenbank und docker-proxy wieder hoch (CI, 02.01.2027). `start` wartet auf
# einen laufenden Start; `stop` faehrt ueber ExecStop den ganzen Stapel herunter.
sudo timeout 400 systemctl start arasul-platform.service
RC=$?
pruefe "der gestaffelte Start ist durch" "$(ja [ "$RC" = 0 ])" "Rueckgabe $RC"
[ "$RC" = 0 ] || tail -30 "$GERAET/logs/startup.log"
docker stop self-healing-agent >/dev/null
docker stop dashboard-backend >/dev/null
skript Ohne-Verwaltung
traegt Ohne-Verwaltung "$T/Ohne-Verwaltung.txt" 'dashboard-backend: beendet'
traegt Ohne-Verwaltung "$T/Ohne-Verwaltung.txt" 'Tabelle oder Spalte fehlt'
traegt Ohne-Verwaltung "$T/Ohne-Verwaltung.txt" 'Fassung: 99.0.0'
zeige "$T/Ohne-Verwaltung.txt"
docker stop docker-proxy postgres-db >/dev/null
skript Fast-alles-aus
traegt Fast-alles-aus "$T/Fast-alles-aus.txt" 'postgres-db: beendet'
traegt Fast-alles-aus "$T/Fast-alles-aus.txt" 'Nicht lesbar'
zeige "$T/Fast-alles-aus.txt"
pruefe "kein Hilfscontainer bleibt zurueck" "$(ja [ -z "$(docker ps -aq --filter label=com.docker.compose.oneoff=True)" ])"
ende
