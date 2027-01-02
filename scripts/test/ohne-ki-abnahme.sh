#!/bin/bash
# =============================================================================
# Arasul ohne lokale KI, auf x86-Linux ohne Grafikkarte (J66, 31.12.2026)
# =============================================================================
# Laeuft in einem frisch ausgepackten Artefakt (CI: Job "Ohne lokale KI") und
# geht den Weg eines Kunden mit einem gewoehnlichen Server, mit dem ECHTEN
# Schalter und ohne `ARASUL_TROCKENLAUF`:
#
#   1. `./install.sh` ohne Schalter: bricht ab, nennt den Schalter, schreibt nichts
#   2. `./install.sh --ohne-lokale-ki` bis zum Ende
#   3. genau die Container ohne KI, alle gesund; Status "OK"
#   4. anmelden, App einspielen, Flow gegen eine feste OpenAI-Antwort
#      und der KI-Zugang des Geraets (J67): Beleg, Bild, Rolle mit eigenem Modell;
#      davor, ganz ohne KI, ein Flow mit Freigabe durch eine zweite Person (J73);
#      derselbe Flow mit Zugang: der Anbieter sieht nichts davon, auch gestoert (J77)
#   5. sichern und den Datenbankabzug zurueckholen
#   6. den Stapel neu starten, wie nach einem Stromausfall (systemd-Einheit)
#   7. danach: Status "OK", App da, und die Selbstheilung hat NICHTS getan
#   8. Speicher je Dienst
#   9. derselbe Flow mit lokaler KI: mit Modell schreibt es den Satz zum Schluss,
#      ohne Modell laeuft die Freigabe trotzdem (J77). Die lokale KI ist auch hier
#      die Probe-App, sie spricht dafuer wie Ollama.
#  10. ein Lauf, der auf seine Freigabe wartet, bleibt bei der KI, mit der er
#      begann (J79): lokal, angehalten mit einem Satz, oder beim Anbieter
#
# ROT WIRD ER, wenn `llm-service` wieder irgendwo fest eingetragen ist: dann
# entsteht sein Container (oder der Start scheitert an der NVIDIA-Laufzeit).
#
# DAS EXTERNE MODELL ist die Probe-App selbst (`/v1/chat/completions` in
# `tests/probe-arten/backend/server.js`): sie antwortet, was im Auftrag zwischen
# <<< und >>> steht. Es verlaesst nichts den Rechner.
#
# Aufruf (im ausgepackten Artefakt, als UID 1000 mit Docker und sudo):
#   PROBE_APP=/pfad/zu/tests/probe-arten bash scripts/test/ohne-ki-abnahme.sh
#
# NUR AUF EINEM WEGWERF-RECHNER: das Skript installiert wirklich.
# Rueckgabe 0, wenn jede Pruefung gruen war.
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$WURZEL" || exit 1
# shellcheck source=scripts/lib/lokale-ki.sh
source scripts/lib/lokale-ki.sh

rot=0
pruefe() { # <Beschriftung> <ja|nein> [Hinweis]
  if [ "$2" = ja ]; then
    printf 'gruen  %s%s\n' "$1" "${3:+  ($3)}"
  else
    rot=$((rot + 1))
    printf 'ROT    %s%s\n' "$1" "${3:+  ($3)}"
  fi
}
ja() { if "$@" >/dev/null 2>&1; then echo ja; else echo nein; fi; }
abschnitt() { printf '\n== %s ==\n' "$1"; }
ende() {
  echo
  if [ "$rot" -eq 0 ]; then echo "Ohne lokale KI: GRUEN"; exit 0; fi
  echo "Ohne lokale KI: ROT, ${rot} Pruefung(en)."
  exit 1
}

PASSWORT="${ARASUL_PROBE_PASSWORT:-AbnahmeCi2026x}"
PROBE_APP="${PROBE_APP:?Pfad zu tests/probe-arten fehlt (steht nicht im Artefakt)}"
APP=probe-arten
BASIS=https://localhost
ARBEIT="$(mktemp -d)"
trap 'rm -rf "$ARBEIT"' EXIT

feld() { # JSON von stdin, Pfad a.b.0
  python3 -c 'import sys,json
try: d = json.load(sys.stdin)
except Exception: print(""); raise SystemExit
for k in sys.argv[1].split("."):
    if isinstance(d, list): d = d[int(k)] if k.isdigit() and int(k) < len(d) else None
    elif isinstance(d, dict): d = d.get(k)
    else: d = None
    if d is None: break
print("" if d is None else (json.dumps(d, ensure_ascii=False) if isinstance(d, (bool, dict, list)) else d))' "$1"
}
CODE=""
ruf() { # <verb> <pfad> [leib]: setzt $CODE, Rumpf in $ARBEIT/rumpf
  local -a mehr=()
  [ -n "${3:-}" ] && mehr=(-H 'content-type: application/json' -d "$3")
  CODE="$(curl -sk -o "$ARBEIT/rumpf" -w '%{http_code}' --max-time 300 -X "$1" \
    -H "authorization: Bearer ${TOK:-}" "${mehr[@]}" "$BASIS$2")"
}
rumpf() { cat "$ARBEIT/rumpf" 2>/dev/null; }
sql() { docker exec postgres-db psql -U arasul -d arasul_db -tA -c "$1" 2>&1; }

# --- 0. Der Rechner ---------------------------------------------------------------
abschnitt "0. Der Rechner"
pruefe "x86_64" "$(ja [ "$(uname -m)" = x86_64 ])" "$(uname -m)"
if gpu_vorhanden; then
  echo "Hier ist eine NVIDIA-Grafikkarte: dieser Lauf sagt dann nichts. Abbruch." >&2
  exit 2
fi
pruefe "keine NVIDIA-Grafikkarte" ja
pruefe "UID 1000, wie am Geraet" "$(ja [ "$(id -u)" -eq 1000 ])" "UID $(id -u)"
if [ -n "$(docker ps -aq --filter label=com.docker.compose.project=arasul-platform)" ] || [ -f .env ]; then
  echo "Hier steht schon eine Installation. Dieses Skript gehoert auf einen leeren Rechner." >&2
  exit 2
fi
[ "$rot" -eq 0 ] || ende

# --- 1. Ohne Schalter, ohne Tastatur ------------------------------------------------
abschnitt "1. ./install.sh ohne Schalter"
aus="$(bash ./install.sh --ssh-behalten --passwort "$PASSWORT" </dev/null 2>&1)"
rc=$?
pruefe "bricht ab" "$(ja [ "$rc" -ne 0 ])" "Rueckgabe $rc"
pruefe "nennt --ohne-lokale-ki" "$(ja grep -q -- '--ohne-lokale-ki' <<<"$aus")"
pruefe "hat keine .env geschrieben" "$(ja [ ! -e .env ])"

# --- 2. Die Installation -------------------------------------------------------------
abschnitt "2. ./install.sh --ohne-lokale-ki"
belegt_mb() { df -Pm . | awk 'NR == 2 { print $3 }'; }
vor_mb="$(belegt_mb)"; vor_s=$SECONDS
# Wie auf einem nackten Server: nichts hier kann einen bcrypt-Hash erzeugen, das
# muss der Bootstrap im Backend-Container tun (J88). Die Laeufer bringen mehr mit.
mkdir -p "$ARBEIT/nackt"
printf '#!/bin/sh\nexit 1\n' > "$ARBEIT/nackt/htpasswd"; chmod +x "$ARBEIT/nackt/htpasswd"
echo 'raise ImportError("nackter Server")' > "$ARBEIT/nackt/bcrypt.py"
PATH="$ARBEIT/nackt:$PATH" PYTHONPATH="$ARBEIT/nackt" \
  bash ./install.sh --ohne-lokale-ki --ssh-behalten --passwort "$PASSWORT" </dev/null 2>&1 | tee "$ARBEIT/installation.txt"
rc=${PIPESTATUS[0]}
pruefe "install.sh endet mit 0" "$(ja [ "$rc" -eq 0 ])" "Rueckgabe $rc"
bash scripts/test/installer-meldungen.sh --ausgabe "$ARBEIT/installation.txt" . || rot=$((rot + 1))
pruefe "der Hash kam aus dem Backend" \
  "$(ja [ "$(grep -cE 'Startpasswort uebernommen, das Konto entsteht|\] Passwort-Hash generiert' "$ARBEIT/installation.txt")" = 2 ])"
echo "Gemessen: Installation $((SECONDS - vor_s)) s, danach $(($(belegt_mb) - vor_mb)) MB mehr belegt"
# Nennt das Artefakt fertige Images (J70), darf hier nichts gebaut worden sein.
if [ -f arasul-images.txt ]; then
  gebaut="$(docker system df --format '{{.Type}} {{.TotalCount}}' | sed -n 's/^Build Cache //p')"
  pruefe "fertige Images geladen, nichts gebaut" "$(ja [ "$gebaut" = 0 ])" "Bau-Zwischenspeicher: $gebaut"
fi
[ -f .env ] || ende
pruefe "die .env haelt die Wahl fest" "$(ja [ "$(lokale_ki_wahl .env)" = nein ])"
pruefe "die .env nennt das Profil nicht" "$([ "$(ja lokale_ki_an .env)" = nein ] && echo ja || echo nein)"

# --- 3. Die Container -----------------------------------------------------------------
gesund() { # wartet, bis jeder Dienst des Compose gesund ist (oder ohne Healthcheck laeuft)
  local frist=$((SECONDS + $1)) offen d id z
  while :; do
    offen=''
    for d in $(docker compose config --services 2>/dev/null); do
      id="$(docker compose ps -aq "$d" 2>/dev/null)"
      z="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "${id:-nichts}" 2>/dev/null)"
      case "$z" in healthy|running) ;; *) offen="$offen $d:${z:-fehlt}" ;; esac
    done
    [ -z "$offen" ] && return 0
    [ "$SECONDS" -lt "$frist" ] || { echo "$offen"; return 1; }
    sleep 5
  done
}
keine_ki() {
  local da
  da="$(docker ps -a --format '{{.Names}}' | grep -E '^(llm-service|embedding-service)$' | tr '\n' ' ')"
  pruefe "kein Container der lokalen KI" "$(ja [ -z "$da" ])" "$da"
  da="$(docker images --format '{{.Repository}}' | grep -E 'llm-service|embedding-service' | tr '\n' ' ')"
  pruefe "kein Abbild der lokalen KI gebaut" "$(ja [ -z "$da" ])" "$da"
}
status_ok() { # die CPU ist nach dem Bau kurz ueber 80 %: bis zu drei Minuten warten
  local frist=$((SECONDS + 180)) s=''
  while [ "$SECONDS" -lt "$frist" ]; do
    ruf GET /api/system/status
    s="$(rumpf | feld status)"
    [ "$s" = OK ] && break
    sleep 5
  done
  pruefe "/api/system/status: OK" "$(ja [ "$s" = OK ])" \
    "$s, Warnungen $(rumpf | feld warnings), kritisch $(rumpf | feld criticals)"
  pruefe "  Modell und Einbettung: nicht gewaehlt" \
    "$(ja [ "$(rumpf | feld llm)$(rumpf | feld embeddings)" = nicht_gewaehltnicht_gewaehlt ])"
  ruf GET '/api/health?detail=true'
  pruefe "ausfuehrliche Gesundheit: OK" "$(ja [ "$(rumpf | feld status)" = OK ])" "$(rumpf | feld checks)"
}
abschnitt "3. Container und Status"
offen="$(gesund 300)" && ok=ja || ok=nein
pruefe "alle Dienste gesund: $(docker compose config --services | tr '\n' ' ')" "$ok" "$offen"
keine_ki
TOK="$(curl -sk --max-time 30 -H 'content-type: application/json' \
  -d "{\"username\":\"admin\",\"password\":\"$PASSWORT\"}" "$BASIS/api/auth/login" | feld token)"
pruefe "Anmeldung mit dem Startpasswort" "$(ja [ -n "$TOK" ])"
[ -n "$TOK" ] || ende
status_ok

# --- 4. App und Flow --------------------------------------------------------------------
abschnitt "4. App einspielen, Flow gegen eine feste OpenAI-Antwort"
cp -R "$PROBE_APP" "$ARBEIT/paket"
node scripts/test/nachweis-stempeln.mjs "$ARBEIT/paket"
tar czf "$ARBEIT/paket.tgz" -C "$ARBEIT/paket" .
ruf POST /api/v1/external/api-keys '{"name":"Abnahme ohne KI","allowed_endpoints":["app:deploy","flow:run","llm:chat","llm:status","document:extract"]}'
SCHLUESSEL="$(rumpf | feld api_key)"
CODE="$(curl -sk -o "$ARBEIT/rumpf" -w '%{http_code}' --max-time 600 -H "x-api-key: $SCHLUESSEL" \
  -F "paket=@$ARBEIT/paket.tgz" "$BASIS/api/v1/external/apps")"
pruefe "App in den Teststand" "$(ja [ "$CODE" = 201 ])" "HTTP $CODE"
[ "$CODE" = 201 ] || rumpf
ruf POST /api/freigaben '{"app_id":"gibt-es-nicht","benutzer_id":1}'
pruefe "Freigabe einer unbekannten App: 400 mit einem Satz (J88)" \
  "$(ja [ "$CODE $(rumpf | feld error.message | grep -c 'gibt-es-nicht.*gibt es auf diesem Gerät nicht')" = '400 1' ])" "$(rumpf | feld error.message)"
CODE="$(curl -sk -o "$ARBEIT/rumpf" -w '%{http_code}' --max-time 300 -X POST -H "x-api-key: $SCHLUESSEL" \
  -H 'content-type: application/json' -d '{"ziel":"live"}' "$BASIS/api/v1/external/apps/$APP/schalten")"
pruefe "App live geschaltet" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE"
ruf GET /api/benutzer
ich="$(rumpf | feld data.0.id)"
ruf POST /api/freigaben "{\"app_id\":\"$APP\",\"benutzer_id\":${ich:-0}}"
pruefe "App freigegeben" "$(ja grep -q '^20[01]$' <<<"$CODE")" "HTTP $CODE"
# Ein Flow, der eine Freigabe verlangen KANN, startet nur, wenn sie jemand
# anderes entscheiden koennte. Dafuer eine zweite Person.
ruf POST /api/benutzer '{"vorname":"Mia","nachname":"Muster","email":"mia.muster@example.org"}'
zweite="$(rumpf | feld data.id)"
zweite_pw="$(rumpf | feld startpasswort)"
ruf POST /api/freigaben "{\"app_id\":\"$APP\",\"benutzer_id\":${zweite:-0}}"
pruefe "eine zweite Person angelegt und freigegeben" "$(ja grep -q '^20[01]$' <<<"$CODE")" "HTTP $CODE"

app_antwortet() {
  local frist=$((SECONDS + 180))
  while [ "$SECONDS" -lt "$frist" ]; do
    ruf GET "/apps/$APP/api/gesund"
    [ "$CODE" = 200 ] && { echo ja; return; }
    sleep 3
  done
  echo nein
}
# Nach einem Neustart zaehlt der Weg, den die naechste Zeile benutzt. Traefik fragt
# das Backend alle zehn Sekunden selbst ab: fiel eine Abfrage in den Neustart,
# antwortet es unter /api bis zur naechsten mit 503, auch wenn der Container schon
# gesund ist. Die Wege der App haengen nicht daran, sie sagen dazu nichts.
backend_wieder_da() { # <Beschriftung>
  local frist
  offen="$(gesund 300)" && ok=ja || ok=nein
  pruefe "$1" "$ok" "$offen"
  frist=$((SECONDS + 60))
  while ruf GET /api/health; [ "$CODE" != 200 ] && [ "$SECONDS" -lt "$frist" ]; do sleep 1; done
  pruefe "  und ueber Traefik erreichbar" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE"
  pruefe "  die App antwortet" "$(app_antwortet)" "HTTP $CODE"
}
flow_startet() { # <Abfrage>: setzt $LAUF, leer mit $STATUS, wenn keiner entstand
  ruf POST "/apps/$APP/api/starten?$1"
  LAUF="$(rumpf | feld lauf)"
  STATUS="kein Lauf, HTTP $CODE $(rumpf | head -c 200)"
  [ -n "$LAUF" ]
}
lauf_wird() { # <Stand>: wartet auf ihn; setzt $STATUS, die Antwort zum Lauf steht im Rumpf
  local frist=$((SECONDS + 180))
  [ -n "$LAUF" ] || return 1
  while [ "$SECONDS" -lt "$frist" ]; do
    ruf GET "/apps/$APP/api/lauf?lauf=$LAUF"
    STATUS="$(rumpf | feld status)"
    [ "$STATUS" = "$1" ] && return 0
    case "$STATUS" in fertig|fehler|abgebrochen|abgelaufen) return 1 ;; esac
    sleep 2
  done
  return 1
}
flow_laeuft() { # [Abfrage]: ein Lauf von Anfang bis Ende
  flow_startet "${1:-flow=texte&thema=Wartung}" && lauf_wird fertig
}
pruefe "die App antwortet" "$(app_antwortet)" "HTTP $CODE"

# --- 4b. Der KI-Zugang des Geraets (J67) ----------------------------------------------
abschnitt "4b. Ein KI-Zugang fuer das ganze Geraet"
GEHEIM="sk-probe-$(openssl rand -hex 12)"
satz_statt_technik() { # <Beschriftung>: der Rumpf nennt, was fehlt, und keinen internen Namen
  pruefe "$1" "$(grep -q 'Kein KI-Modell eingerichtet' "$ARBEIT/rumpf" \
    && ! grep -qE 'ENOTFOUND|EAI_AGAIN|ECONNREFUSED|llm-service' "$ARBEIT/rumpf" && echo ja || echo nein)" \
    "HTTP $CODE $(rumpf | head -c 220)"
}
app_ruf() { # <pfad> [curl-Angaben...]: mit dem API-Schluessel, setzt $CODE
  local pfad="$1"; shift
  CODE="$(curl -sk -o "$ARBEIT/rumpf" -w '%{http_code}' --max-time 300 \
    -H "x-api-key: $SCHLUESSEL" "$@" "$BASIS/api/v1/external/$pfad")"
}
betriebsart() { # <Beschriftung> <Art> <Text> <Bild> <Modelle>: Kontrakt und beide Modelllisten (J68)
  app_ruf contract
  pruefe "$1: der Kontrakt sagt $2" \
    "$(ja [ "$(rumpf | feld data.ki.stand.betriebsart) $(rumpf | feld data.ki.stand.text) $(rumpf | feld data.ki.stand.bild) $(rumpf | feld data.ki.stand.einbettung)" = "$2 $3 $4 false" ])" \
    "$(rumpf | feld data.ki.stand)"
  app_ruf models
  pruefe "  models nennt: ${5:-nichts}" \
    "$(ja [ "$(rumpf | python3 -c 'import json,sys; print(" ".join(m["id"] for m in json.load(sys.stdin)["models"]))' 2>&1)" = "$5" ])" \
    "HTTP $CODE $(rumpf | feld default_model)"
  CODE="$(curl -sk -o "$ARBEIT/rumpf" -w '%{http_code}' --max-time 30 -H "x-api-key: $SCHLUESSEL" "$BASIS/v1/models")"
  pruefe "  v1/models ebenso" \
    "$(ja [ "$(rumpf | python3 -c 'import json,sys; print(" ".join(m["id"] for m in json.load(sys.stdin)["data"]))' 2>&1)" = "$5" ])" "HTTP $CODE"
}
belegfoto() {
  app_ruf document/extract-structured -F "file=@$ARBEIT/beleg.png;type=image/png" \
    --form-string 'schema={"type":"object","properties":{"betrag":{"type":"string"}}}' \
    --form-string 'instructions=<<<{"betrag": "12,50"}>>>'
}
# Das Foto entsteht hier, damit keines im Repo liegt; gelesen wird es von der
# Texterkennung am Geraet, wie jedes Belegfoto.
docker compose exec -T document-indexer python3 -c '
import io, sys
from PIL import Image, ImageDraw, ImageFont
bild = Image.new("RGB", (900, 300), "white")
ImageDraw.Draw(bild).text((40, 90), "Quittung Betrag 12,50 EUR", fill="black", font=ImageFont.load_default(size=56))
puffer = io.BytesIO(); bild.save(puffer, "PNG"); sys.stdout.buffer.write(puffer.getvalue())' > "$ARBEIT/beleg.png"
pruefe "ein Belegfoto liegt bereit" "$(ja [ -s "$ARBEIT/beleg.png" ])" "$(wc -c < "$ARBEIT/beleg.png") Bytes"
python3 -c 'import base64, json, sys
print(json.dumps({"prompt": "Was ist zu sehen? <<<Bilder: #BILDER#>>>", "images": [base64.b64encode(open(sys.argv[1], "rb").read()).decode()]}))' \
  "$ARBEIT/beleg.png" > "$ARBEIT/bildfrage.json"

echo "-- ohne Zugang: ein Satz, kein Fehlercode"
betriebsart "ohne Zugang" ohne false false ""
app_ruf llm/chat -H 'content-type: application/json' -d '{"prompt":"Hallo"}'
satz_statt_technik "llm/chat sagt, was fehlt"
belegfoto
satz_statt_technik "document/extract-structured sagt, was fehlt"
flow_laeuft 'flow=rollenmodell' && ok=nein || ok=ja
pruefe "der Flow scheitert" "$ok" "$STATUS"
satz_statt_technik "  und sagt, was fehlt"

echo "-- ohne Zugang: was keine KI braucht, laeuft (J73)"
app_ruf contract
pruefe "der Kontrakt sagt es dem Kit: flows_ohne_ki" "$(ja [ "$(rumpf | feld data.ki.stand.flows_ohne_ki)" = true ])"
TOK_ADMIN="$TOK"
TOK_ZWEITE="$(curl -sk --max-time 30 -H 'content-type: application/json' \
  -d "{\"username\":\"mia.muster@example.org\",\"password\":\"$zweite_pw\"}" "$BASIS/api/auth/login" | feld token)"
pruefe "die zweite Person meldet sich an" "$(ja [ -n "$TOK_ZWEITE" ])"
entscheidet() { # <token>: bestaetigt die offene Freigabe des Laufs, setzt $CODE
  local anfrage
  anfrage="$(sql "SELECT id FROM approvals WHERE run_id = ${LAUF:-0} AND status = 'offen'")"
  TOK="$1"
  ruf POST "/api/freigabe-anfragen/${anfrage:-0}/bestaetigen" '{}'
  TOK="$TOK_ADMIN"
}
freigabe_bis_zum_ende() { # <Beschriftung> <Hinweis am Lauf, leer: der Satz vom Modell> [neustart]
  flow_startet flow=freigabe && lauf_wird wartend && ok=ja || ok=nein
  pruefe "$1: der Lauf haelt an der Freigabe" "$ok" "$STATUS $(rumpf | feld fehler)"
  if [ "${3:-}" = neustart ]; then
    docker compose restart dashboard-backend >/dev/null 2>&1
    backend_wieder_da "  das Backend ist nach dem Neustart gesund"
    lauf_wird wartend && ok=ja || ok=nein
    pruefe "  der Lauf wartet noch" "$ok" "$STATUS"
  fi
  entscheidet "$TOK_ADMIN"
  pruefe "  wer eingereicht hat, entscheidet nicht" "$(ja [ "$CODE" = 403 ])" "HTTP $CODE"
  entscheidet "$TOK_ZWEITE"
  pruefe "  die zweite Person bestaetigt" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE $(rumpf | head -c 200)"
  lauf_wird fertig && ok=ja || ok=nein
  pruefe "  der Lauf geht bis zum Ende" "$ok" "$STATUS $(rumpf | feld fehler)"
  if [ -z "$2" ]; then
    pruefe "  das Modell hat den Satz zum Schluss geschrieben, ohne Hinweis" \
      "$([ "$(rumpf | feld hinweise)" = '[]' ] && grep -q '^Satz vom Modell: .*Freigabe erteilt von' <<<"$(rumpf | feld ergebnis)" && echo ja || echo nein)" \
      "$(rumpf | feld ergebnis | tr '\n' ' ') $(rumpf | feld hinweise)"
    return
  fi
  pruefe "  das Ergebnis nennt die Freigabe und den Schritt danach" \
    "$(rumpf | feld ergebnis | tr '\n' ' ' | grep -q 'freigeben: Freigabe erteilt von .*nachsehen: .*"ok"' && echo ja || echo nein)" \
    "$(rumpf | feld ergebnis | tr '\n' ' ')"
  pruefe "  und der Lauf sagt, warum kein Satz dabei ist" "$(ja grep -q "$2" <<<"$(rumpf | feld hinweise.0)")" "$(rumpf | feld hinweise)"
}
KEINE_KI='keine KI beteiligt'
freigabe_bis_zum_ende "Flow ohne KI-Schritt" "$KEINE_KI"
freigabe_bis_zum_ende "mit Neustart, waehrend er wartet" "$KEINE_KI" neustart
flow_laeuft flow=gemischt && ok=nein || ok=ja
pruefe "ein Flow mit KI-Schritt nach der Freigabe scheitert" "$ok" "$STATUS"
satz_statt_technik "  und sagt, was fehlt"
halbes="$(sql "SELECT (SELECT count(*) FROM flow_run_steps WHERE run_id = ${LAUF:-0}) + (SELECT count(*) FROM approvals WHERE run_id = ${LAUF:-0})")"
pruefe "  vor dem ersten Schritt: kein Schritt, keine Freigabe" "$([ -n "$LAUF" ] && [ "$halbes" = 0 ] && echo ja || echo nein)" "Lauf ${LAUF:-keiner}, $halbes"

echo "-- mit Zugang"
zugang() { # <Schluesselteil des Rumpfs>
  ruf PUT /api/ki-zugang "{\"name\":\"Probe\",\"basis_url\":\"http://arasul-app-$APP-live:8080/v1\",\"modell_text\":\"fest\",\"modell_bild\":\"fest-bild\"$1}"
}
zugang ",\"schluessel\":\"$GEHEIM\""
pruefe "Zugang eingetragen und benutzt" "$(ja [ "$CODE$(rumpf | feld data.wird_benutzt)" = 200true ])" "HTTP $CODE"
pruefe "die Antwort nennt den Schluessel nicht" "$([ "$(ja grep -q "$GEHEIM" "$ARBEIT/rumpf")" = nein ] && echo ja || echo nein)"
ruf GET /api/ki-zugang
pruefe "auch das Lesen nicht, nur die letzten vier Zeichen" \
  "$([ "$(ja grep -q "$GEHEIM" "$ARBEIT/rumpf")" = nein ] && [ "$(rumpf | feld data.zugang.endet_auf)" = "${GEHEIM: -4}" ] && echo ja || echo nein)"
zeile="$(sql "SELECT count(*) FROM ki_zugang WHERE schluessel IS NOT NULL AND position(convert_to('$GEHEIM','UTF8') in schluessel) = 0")"
pruefe "in der Datenbank liegt er verschluesselt" "$(ja [ "$zeile" = 1 ])" "$zeile"
ruf POST /api/ki-zugang/pruefen
pruefe "Verbindung pruefen: beide Modelle antworten" "$(ja [ "$(rumpf | feld data.ok)" = true ])" "$(rumpf | feld data.geprueft)"

betriebsart "mit Zugang" extern true true "fest fest-bild"
app_ruf llm/chat -H 'content-type: application/json' -d "@$ARBEIT/bildfrage.json"
pruefe "llm/chat mit Bild: das Bild kommt beim Modell an" \
  "$(ja [ "$(rumpf | feld response)" = 'Bilder: 1' ])" "HTTP $CODE $(rumpf | feld model): $(rumpf | feld response)"
belegfoto
pruefe "Belegfoto auslesen: der Betrag kommt zurueck" "$(ja [ "$(rumpf | feld data.betrag)" = '12,50' ])" "HTTP $CODE $(rumpf | feld data)"
pruefe "  und das Geraet hat das Foto gelesen" "$(ja grep -qi 'quittung' <<<"$(rumpf | feld extracted_text)")" "$(rumpf | feld extracted_text | tr '\n' ' ' | head -c 120)"
zaehler() { ruf GET "/apps/$APP/api/zaehler"; rumpf | feld aufrufe; }
stelle() { # <Abfrage>: die Probe-App verstellt den Anbieter oder die lokale KI
  ruf POST "/apps/$APP/api/stellen?$1"
  pruefe "Probe gestellt: $1" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE"
}
vor="$(zaehler)"
freigabe_bis_zum_ende "mit Zugang, Flow ohne KI-Schritt" "$KEINE_KI"
nach="$(zaehler)"
pruefe "  der Anbieter wurde dafuer nicht gefragt" "$([ -n "$vor" ] && [ "$vor" = "$nach" ] && echo ja || echo nein)" "$vor, danach $nach"
flow_laeuft 'flow=rollenmodell' && ok=ja || ok=nein
pruefe "Flow mit Rollenmodell laeuft durch" "$ok" "$STATUS $(rumpf | feld fehler)"
pruefe "  ohne Hinweis" "$(ja [ "$(rumpf | feld hinweise)" = '[]' ])" "$(rumpf | feld hinweise)"
flow_laeuft 'flow=rollenmodell&pruefung=HTTP%20500' && ok=ja || ok=nein
pruefe "scheitert eine Rolle, sagt es der fertige Lauf" \
  "$([ "$ok" = ja ] && grep -q 'pruefer' <<<"$(rumpf | feld hinweise.0)" && echo ja || echo nein)" "$STATUS $(rumpf | feld hinweise)"
pruefe "  und ihn hat der Anbieter gesehen (Gegenprobe zum Zaehler)" "$(ja [ "$(zaehler)" -gt "${nach:-0}" ])"

echo "-- mit Zugang, der Anbieter ist gestoert (J77)"
stelle anbieter=weg
vor="$(zaehler)"
freigabe_bis_zum_ende "gestoerter Anbieter, Flow ohne KI-Schritt" "$KEINE_KI"
nach="$(zaehler)"
pruefe "  der Anbieter wurde dafuer nicht gefragt" "$([ -n "$vor" ] && [ "$vor" = "$nach" ] && echo ja || echo nein)" "$vor, danach $nach"
flow_laeuft flow=texte
pruefe "ein Flow mit KI-Schritt scheitert dabei (Gegenprobe)" "$(ja [ "$STATUS" = fehler ])" "$STATUS"
stelle anbieter=da
docker compose logs --no-color dashboard-backend > "$ARBEIT/backend.log" 2>&1
pruefe "der Schluessel steht in keinem Protokoll" "$([ "$(ja grep -q "$GEHEIM" "$ARBEIT/backend.log")" = nein ] && echo ja || echo nein)"

# --- 4c. Die Einstellung an einem Flow gilt vor dem Zugang ----------------------------
abschnitt "4c. Ein Flow mit eigenem externen Modell"
flow_modell() { # <Server> [Schluesselteil] [Flow]
  ruf PUT "/api/apps/$APP/flows/${3:-texte}/modell" \
    "{\"extern\":{\"anbieter\":\"Probe\",\"modell\":\"fest\",\"basis_url\":\"http://$1:8080/v1\"${2:-}}}"
}
flow_modell "arasul-app-$APP-live" ',"schluessel":"sk-probe-flow-1234"'
pruefe "Flow auf das externe Modell gestellt" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE"
flow_modell anderer-server.example
pruefe "ein anderer Server verlangt eine Angabe zum Schluessel" "$(ja [ "$CODE" = 400 ])" "HTTP $CODE $(rumpf | feld error.message)"
flow_modell "arasul-app-$APP-live"
pruefe "derselbe Server nicht" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE"
STATUS=''
flow_laeuft && ok=ja || ok=nein
pruefe "der Flow laeuft durch, ohne Modell am Geraet" "$ok" "$STATUS"

# --- 5. Sichern ---------------------------------------------------------------------------
abschnitt "5. Sicherung"
sicherung="$(docker compose exec -T backup-service /usr/local/bin/backup.sh 2>&1)"
rc=$?
pruefe "backup.sh laeuft durch" "$(ja [ "$rc" -eq 0 ])" "Rueckgabe $rc"
[ "$rc" -eq 0 ] || tail -15 <<<"$sicherung"
pruefe "der Datenbankabzug kommt aus dem Stand zurueck" \
  "$(ja docker compose exec -T backup-service sh -c 'staende.sh zurueckholen latest /backups/pruef-ohne-ki --pfad /arasul/datenbank >/dev/null 2>&1 && test -s /backups/pruef-ohne-ki/arasul/datenbank/arasul_db.sql')"

# --- 6. Neustart, wie nach einem Stromausfall --------------------------------------------------
abschnitt "6. Neustart ueber die systemd-Einheit"
vor="$(docker inspect --format '{{.Id}}' dashboard-backend)"
seit="$(sql 'SELECT NOW()')"
# Der Bootstrap hat den Stapel gestartet, nicht die Einheit: ihr `ExecStop`
# (`docker compose down`) liefe jetzt nicht. Deshalb hier von Hand dasselbe.
docker compose down 2>&1 | tail -5
sudo -n systemctl restart arasul-platform.service
rc=$?
pruefe "arasul-platform.service startet den Stapel" "$(ja [ "$rc" -eq 0 ])" "Rueckgabe $rc"
if [ "$rc" -ne 0 ]; then
  # Alles Weitere waere nur Folgefehler, und jeder kostet eine Wartefrist.
  sudo -n journalctl -u arasul-platform.service --no-pager -n 40
  grep -E '^(User|Group|Protect)' /etc/systemd/system/arasul-platform.service
  id
  ende
fi
offen="$(gesund 300)" && ok=ja || ok=nein
pruefe "alle Dienste wieder gesund" "$ok" "$offen"
nach="$(docker inspect --format '{{.Id}}' dashboard-backend 2>/dev/null)"
pruefe "es war wirklich ein Neustart" "$([ -n "$nach" ] && [ "$vor" != "$nach" ] && echo ja || echo nein)"
keine_ki
status_ok
pruefe "die App ist noch da" "$(app_antwortet)" "HTTP $CODE"
flow_laeuft && ok=ja || ok=nein
pruefe "der Flow laeuft wieder durch" "$ok" "$STATUS"
flow_laeuft 'flow=rollenmodell' && ok=ja || ok=nein
pruefe "der KI-Zugang hat den Neustart ueberstanden" "$ok" "$STATUS"

# --- 7. Die Selbstheilung hatte nichts zu tun ------------------------------------------------------
abschnitt "7. Selbstheilung"
# Ihr Takt sind zehn Sekunden: eine Minute sind sechs Durchlaeufe im Ruhezustand.
sleep 60
anzahl="$(sql 'SELECT count(*) FROM recovery_actions')"
pruefe "keine Heilung ausgeloest, seit der Installation" "$(ja [ "$anzahl" = 0 ])" "$anzahl"
[ "$anzahl" = 0 ] || sql 'SELECT timestamp, action_type, service_name, reason FROM recovery_actions ORDER BY 1'
nennt="$(sql "SELECT count(*) FROM self_healing_events WHERE description ~* 'llm-service|embedding-service|gpu'")"
pruefe "kein Ereignis nennt die lokale KI" "$(ja [ "$nennt" = 0 ])" "$nennt"
echo "Ereignisse seit dem Neustart ($seit):"
sql "SELECT timestamp, severity, event_type, description FROM self_healing_events WHERE timestamp > '$seit' ORDER BY 1 LIMIT 20"
docker compose logs --no-color self-healing-agent > "$ARBEIT/agent.log" 2>&1
pruefe "der Agent laeuft ohne Traceback" "$([ "$(ja grep -q Traceback "$ARBEIT/agent.log")" = nein ] && echo ja || echo nein)"
geprueft="$(docker compose exec -T self-healing-agent python3 -c \
  'import post_reboot_validation as p; ok, text = p.validate_post_reboot_state(); print("BESTANDEN" if ok else "DURCHGEFALLEN", text)' 2>&1)"
pruefe "die Pruefung nach dem Neustart besteht" "$(ja grep -q '^BESTANDEN' <<<"$geprueft")" "$(tail -8 <<<"$geprueft" | tr '\n' ' ')"

# --- 8. Speicher -------------------------------------------------------------------------------------
abschnitt "8. Speicher je Dienst, im Leerlauf"
docker stats --no-stream --format '{{.Name}}\t{{.MemUsage}}' | sort
df -h / | tail -1

# --- 9. Mit lokaler KI ---------------------------------------------------------------------------------
abschnitt "9. Mit lokaler KI: der Satz zum Schluss, und ohne Modell trotzdem bis zum Ende"
# Nur das Backend, und nur ueber seine Umgebung: die `.env` bleibt, wie sie ist.
# Zuletzt, damit Abschnitt 7 die Selbstheilung ohne diesen Umbau misst.
COMPOSE_PROFILES=lokale-ki LLM_SERVICE_HOST="arasul-app-$APP-live" LLM_SERVICE_PORT=8080 \
  docker compose up -d --no-deps --no-build dashboard-backend 2>&1 | tail -3
backend_wieder_da "das Backend ist gesund"
app_ruf contract
pruefe "der Kontrakt sagt lokal" "$(ja [ "$(rumpf | feld data.ki.stand.betriebsart)" = lokal ])" "$(rumpf | feld data.ki.stand)"
vor="$(zaehler)"
stelle modell=da
freigabe_bis_zum_ende "lokale KI, Flow ohne KI-Schritt" ''
stelle modell=fehlt
freigabe_bis_zum_ende "lokale KI ohne Modell, Flow ohne KI-Schritt" 'konnte keinen zusammenfassenden Text schreiben'
# Nicht `texte`: der Flow hat seit 4c einen eigenen Anbieter.
flow_laeuft flow=rollenmodell
pruefe "ein Flow mit KI-Schritt scheitert dabei (Gegenprobe)" "$(ja [ "$STATUS" = fehler ])" "$STATUS"
nach="$(zaehler)"
pruefe "der eingetragene Anbieter wurde nie gefragt" "$([ -n "$vor" ] && [ "$vor" = "$nach" ] && echo ja || echo nein)" "$vor, danach $nach"

# --- 10. Ein wartender Lauf bleibt bei seiner KI (J79) -----------------------------------------------
abschnitt "10. Anbieter eingetragen, waehrend ein Lauf wartet"
stelle modell=da
wartet() { # <Beschriftung>: `gemischt` haelt an der Freigabe, sein KI-Schritt kommt danach
  flow_startet flow=gemischt && lauf_wird wartend && ok=ja || ok=nein
  pruefe "$1: der Lauf haelt an der Freigabe" "$ok" "$STATUS $(rumpf | feld fehler)"
}
geht_weiter() { # <Stand> <Beschriftung> <gefragt: ja|nein>: bestaetigen, und hat der Anbieter etwas gesehen?
  local davor danach gefragt=nein
  davor="$(zaehler)"
  entscheidet "$TOK_ZWEITE"
  pruefe "  die zweite Person bestaetigt" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE $(rumpf | head -c 200)"
  lauf_wird "$1" && ok=ja || ok=nein
  ERGEBNIS="$(rumpf | feld ergebnis | tr '\n' ' ')"; FEHLER_AM_LAUF="$(rumpf | feld fehler)"
  pruefe "  $2" "$ok" "$STATUS $FEHLER_AM_LAUF"
  danach="$(zaehler)"
  [ "${danach:-0}" -gt "${davor:-0}" ] && gefragt=ja
  pruefe "  der Anbieter wurde gefragt: $3" "$([ -n "$davor" ] && [ -n "$danach" ] && [ "$gefragt" = "$3" ] && echo ja || echo nein)" "$davor, danach $danach"
}

wartet "lokal begonnen"
flow_modell "arasul-app-$APP-live" ',"schluessel":"sk-probe-flow-1234"' gemischt
pruefe "  danach steht am Flow ein Anbieter" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE"
docker compose restart dashboard-backend >/dev/null 2>&1
backend_wieder_da "  das Backend ist nach dem Neustart gesund"
geht_weiter fertig "der Lauf geht bis zum Ende" nein
pruefe "  und die lokale KI hat ihn geschrieben" "$(ja grep -q '^Satz vom Modell: ' <<<"$ERGEBNIS")" "$ERGEBNIS"
wartet "neu eingereicht (Gegenprobe)"
geht_weiter fertig "der neue Lauf geht bis zum Ende" ja

ruf PUT "/api/apps/$APP/flows/gemischt/modell" '{"modell":null}'
pruefe "der Flow gilt wieder wie im Paket" "$(ja [ "$CODE" = 200 ])" "HTTP $CODE"
wartet "lokal begonnen, danach keine lokale KI mehr"
docker compose up -d --no-deps --no-build dashboard-backend 2>&1 | tail -3
backend_wieder_da "  das Geraet rechnet jetzt beim Anbieter"
geht_weiter fehler "der Lauf haelt an" nein
pruefe "  mit einem Satz, der sagt, was zu tun ist" \
  "$(ja grep -q 'mit der KI an diesem Gerät begonnen.*geht er nicht von selbst. Bitte neu einreichen' <<<"$FEHLER_AM_LAUF")" "$FEHLER_AM_LAUF"
wartet "neu eingereicht (Gegenprobe)"
docker compose restart dashboard-backend >/dev/null 2>&1
backend_wieder_da "  beim Anbieter begonnen, das Backend startet neu"
geht_weiter fertig "der Lauf geht dort bis zum Ende" ja

anzahl="$(sql 'SELECT count(*) FROM recovery_actions')"
pruefe "die Selbstheilung hat keinen der Neustarts fuer einen Ausfall gehalten" "$(ja [ "$anzahl" = 0 ])" "$anzahl"
[ "$anzahl" = 0 ] || sql 'SELECT timestamp, action_type, service_name, reason FROM recovery_actions ORDER BY 1'
pruefe "zurueckgestellt, alle Dienste gesund" "$(gesund 300 >/dev/null && echo ja || echo nein)"

ende
