#!/bin/bash
# =============================================================================
# Abnahme J65: Freigabe zeigt nur die Ausgänge des Flows, mit Begründung
# =============================================================================
# Mit der Probe-App `tests/probe-weiche` (Stempel im Namen), ohne eigenen Code
# für die Regeln:
#
#   WEICHE       $ARASUL_BENUTZER reicht eine Reklamation ein; ihre Freigabe trägt
#                die Ausgänge Labor und Praxis, KEIN Nein. In „Für Sie“ von $ARASUL_A
#                (Browser, `ausgang-begruendung-ui.mjs`) gibt es zwei Ausgangs-
#                Knöpfe und ein Begründungsfeld, aber keinen Knopf „Ablehnen“.
#                $ARASUL_A wählt dort Labor mit einer Begründung.
#   LESEN        Die Begründung steht an der Anfrage (GET /freigaben, wie beim
#                Ablehnen) und am Lauf (`ausgang_begruendung`), und die App liest
#                sie über die Plattform-API zurück.
#   JA/NEIN      Der Folge-Flow `labor` stellt eine Ja/Nein-Freigabe: dort bleibt
#                „Ablehnen“, kein Begründungsfeld zum Ja. Ein Ja mit Begründung
#                über die API steht ebenfalls an Anfrage und Lauf.
#   KONTEN       Zwei vorhandene Probekonten; die Zahl der Konten am Gerät ist
#                danach dieselbe wie vorher (kein drittes).
#
# Konten: zwei VORHANDENE Probekonten, nie `admin`, keine neuen. Passwörter
# nur zur Laufzeit, aus Bitwarden:
#
#   ARASUL_URL=https://100.121.244.80 \
#   ARASUL_BENUTZER=probe-admin \
#   ARASUL_PASSWORT="$(geheim get 'Arasul Jet Dashboard, probe-admin (Orin)')" \
#   ARASUL_A=probe-j36-a ARASUL_A_PASSWORT="$(geheim get 'Arasul Orin Probe-Konto probe-j36-a')" \
#   ARASUL_PLAYWRIGHT=<Ordner mit node_modules/playwright> \
#   bash scripts/test/ausgang-begruendung-abnahme.sh
#
# WAS ES ANLEGT, RÄUMT ES WEG: die App `probe-ausgang-<MMDD>` (samt Image,
# Ordnern), ihre Freigaben an die zwei Konten, den Wegwerf-Schlüssel.
#
# Rückgabe 0, wenn jede Prüfung grün war, sonst 1.
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=scripts/test/anmeldung.sh
source "$WURZEL/scripts/test/anmeldung.sh"

BASIS="$ARASUL_URL"
QUELLE="$WURZEL/tests/probe-weiche"
STEMPEL="${ARASUL_STEMPEL:-$(date +%m%d)}"
APP="${ARASUL_AUSGANG_APP:-probe-ausgang-$STEMPEL}"
VERSION="1.0.0"
GEDULD=900
HALT_GEDULD=240
LAUF_GEDULD=600

A="${ARASUL_A:-}"
A_PASS="${ARASUL_A_PASSWORT:-}"

gruen=0
rot=0
pruefe() {
  local was="$1" ok="$2" detail="${3:-}"
  if [ "$ok" = "ja" ]; then
    gruen=$((gruen + 1))
    printf 'gruen  %s%s\n' "$was" "${detail:+  ($detail)}"
  else
    rot=$((rot + 1))
    printf 'ROT    %s%s\n' "$was" "${detail:+  ($detail)}"
  fi
}
ja_wenn() { if [ "$1" = "$2" ]; then echo ja; else echo nein; fi; }
enthaelt() { if grep -qF -- "$2" <<<"$1"; then echo ja; else echo nein; fi; }

if [ -z "$A" ] || [ -z "$A_PASS" ]; then
  echo "ARASUL_A und ARASUL_A_PASSWORT fehlen (vorhandenes Probekonto)."
  exit 1
fi
for wer in "$ARASUL_BENUTZER" "$A"; do
  if [ "$wer" = "admin" ]; then
    echo "Nie das Konto admin: das ist ein echtes Konto. Probekonten nehmen."
    exit 1
  fi
done

RUMPF_DATEI="$(mktemp)"
ARBEIT="$(mktemp -d)"
CODE=""

# ruf <token|schluessel:…> <verb> <pfad> [leib] -- setzt $CODE, Rumpf in $RUMPF_DATEI
ruf() {
  local wer="$1" verb="$2" pfad="$3" leib="${4:-}"
  local -a argumente=(-sk -o "$RUMPF_DATEI" -w '%{http_code}' -X "$verb" --max-time "$GEDULD")
  case "$wer" in
    schluessel:*) argumente+=(-H "x-api-key: ${wer#schluessel:}") ;;
    *) argumente+=(-H "authorization: Bearer $wer") ;;
  esac
  [ -n "$leib" ] && argumente+=(-H 'content-type: application/json' -d "$leib")
  CODE=$(curl "${argumente[@]}" "$BASIS$pfad")
}
rumpf() { cat "$RUMPF_DATEI" 2>/dev/null; }

feld() {
  python3 -c 'import sys,json
try: d = json.load(sys.stdin)
except Exception: print(""); raise SystemExit
for k in sys.argv[1].split("."):
    if isinstance(d, list):
        try: d = d[int(k)]
        except Exception: d = None
    elif isinstance(d, dict): d = d.get(k)
    else: d = None
    if d is None: break
print("" if d is None else (json.dumps(d, ensure_ascii=False) if isinstance(d,(bool,dict,list)) else d))' "$1" 2>/dev/null
}

# Die offene Anfrage eines Laufs aus einer Liste `data`, als JSON, oder leer.
anfrage_zu_lauf() {
  python3 -c 'import sys,json
lauf = int(sys.argv[1])
try: liste = json.load(sys.stdin)["data"]
except Exception: print(""); raise SystemExit
for a in liste:
    if int(a.get("run_id", -1)) == lauf:
        print(json.dumps(a, ensure_ascii=False)); raise SystemExit
print("")' "$1" 2>/dev/null
}

anmelden() {
  curl -sk -X POST -H 'content-type: application/json' --max-time 30 \
    -d "$(python3 -c 'import json,sys; print(json.dumps({"username":sys.argv[1],"password":sys.argv[2]}))' "$1" "$2")" \
    "$BASIS/api/auth/login" | feld token
}

baue_paket() {
  local ordner="$ARBEIT/paket"
  rm -rf "$ordner"
  mkdir -p "$ordner"
  cp -R "$QUELLE/backend" "$QUELLE/flows" "$QUELLE/frontend" "$ordner/"
  python3 - "$QUELLE/app.json" "$ordner/app.json" "$APP" "$VERSION" <<'PY'
import json, sys
quelle, ziel, kennung, version = sys.argv[1:5]
m = json.load(open(quelle))
m["id"] = kennung
m["version"] = version
m["name"] = "Probe: Ausgang (%s)" % kennung.rsplit("-", 1)[-1]
m["backend"]["image"] = "arasul-%s:%s" % (kennung, version)
json.dump(m, open(ziel, "w"), indent=2, ensure_ascii=False)
PY
  node "$WURZEL/scripts/test/nachweis-stempeln.mjs" "$ordner" # J45: der App-Standard
  COPYFILE_DISABLE=1 tar czf "$ARBEIT/paket.tgz" -C "$ordner" . || return 1
  echo "$ARBEIT/paket.tgz"
}

# Wartet, bis der Lauf $1 den Status $2 erreicht (oder einen Endstatus). Setzt $STATUS.
STATUS=""
warte_auf_status() {
  local lauf="$1" ziel="$2" geduld="${3:-$HALT_GEDULD}"
  local ende=$((SECONDS + geduld))
  STATUS=""
  while [ "$SECONDS" -lt "$ende" ]; do
    ruf "$TOK" GET "/apps/$APP/api/lauf?lauf=$lauf"
    STATUS=$(rumpf | feld status)
    [ "$STATUS" = "$ziel" ] && return 0
    case "$STATUS" in fertig | fehler | abgebrochen | abgelaufen) return 1 ;; esac
    sleep 2
  done
  return 1
}

# Wartet, bis zum Lauf $2 eine offene Anfrage in der Liste von $1 steht. Setzt $ZEILE und $ANFRAGE.
ZEILE=""
ANFRAGE=""
warte_auf_anfrage() {
  local tok="$1" lauf="$2" pfad="${3:-/api/freigabe-anfragen}"
  local ende=$((SECONDS + HALT_GEDULD))
  ZEILE=""
  ANFRAGE=""
  while [ "$SECONDS" -lt "$ende" ]; do
    ruf "$tok" GET "$pfad"
    ZEILE=$(rumpf | anfrage_zu_lauf "$lauf")
    if [ -n "$ZEILE" ]; then
      ANFRAGE=$(printf '%s' "$ZEILE" | feld id)
      return 0
    fi
    sleep 3
  done
  return 1
}

HAT=""
in_liste() {
  local tok="$1" pfad="$2" lauf="$3"
  ruf "$tok" GET "$pfad"
  if [ -n "$(rumpf | anfrage_zu_lauf "$lauf")" ]; then HAT=ja; else HAT=nein; fi
}

anzahl_konten() {
  ruf "$TOK" GET /api/benutzer
  rumpf | python3 -c 'import sys,json
try: print(len(json.load(sys.stdin)["data"]))
except Exception: print("")' 2>/dev/null
}

if ! arasul_geraet_erreichbar "$BASIS"; then
  echo "Kein Gerät unter $BASIS."
  exit 1
fi

echo "=== Abnahme J65: Ausgang mit Begründung, $APP gegen $BASIS ==="
echo

# --- 1. Zugänge -------------------------------------------------------------------
TOK=$(arasul_token)
pruefe "Anmeldung als $ARASUL_BENUTZER" "$([ -n "$TOK" ] && echo ja || echo nein)" "HTTP $(arasul_anmeldecode)"
[ -z "$TOK" ] && exit 1
TOK_A=$(anmelden "$A" "$A_PASS")
pruefe "$A meldet sich an" "$([ -n "$TOK_A" ] && echo ja || echo nein)"
[ -z "$TOK_A" ] && exit 1

KONTEN_VORHER=$(anzahl_konten)
ruf "$TOK" GET /api/benutzer
benutzer_id() {
  rumpf | python3 -c 'import sys,json
d = json.load(sys.stdin)["data"]
print(next((str(b["id"]) for b in d if b["username"] == sys.argv[1]), ""))' "$1"
}
ID_ADMIN=$(benutzer_id "$ARASUL_BENUTZER")
ID_A=$(benutzer_id "$A")
pruefe 'Zwei vorhandene Probekonten' \
  "$([ -n "$ID_ADMIN" ] && [ -n "$ID_A" ] && echo ja || echo nein)" \
  "$ARASUL_BENUTZER=$ID_ADMIN $A=$ID_A, Konten am Gerät: $KONTEN_VORHER"

SCHLUESSEL=""
KEY_ID=""
FREIGEGEBEN=()
aufraeumen() {
  for id in "${FREIGEGEBEN[@]:-}"; do
    [ -n "$id" ] && curl -sk -o /dev/null --max-time 30 -X DELETE \
      -H "authorization: Bearer $TOK" "$BASIS/api/freigaben/$APP/$id"
  done
  if [ -n "$SCHLUESSEL" ]; then
    curl -sk -o /dev/null --max-time 300 -X DELETE -H "x-api-key: $SCHLUESSEL" \
      "$BASIS/api/v1/external/apps/$APP?bestaetigung=$APP&dateien=true"
  fi
  if [ -n "$KEY_ID" ]; then
    curl -sk -o /dev/null --max-time 30 -X DELETE -H "authorization: Bearer $TOK" \
      "$BASIS/api/v1/external/api-keys/$KEY_ID"
  fi
  rm -f "$RUMPF_DATEI"
  rm -rf "$ARBEIT"
  printf 'aufgeraeumt  Freigaben zurückgenommen, %s entfernt (mit Ordnern), Wegwerf-Schlüssel widerrufen\n' "$APP"
}
trap aufraeumen EXIT

ANTWORT=$(curl -sk --max-time 30 -X POST -H "authorization: Bearer $TOK" \
  -H 'content-type: application/json' \
  -d "{\"name\":\"Abnahme J65 Ausgang ($APP)\",\"allowed_endpoints\":[\"app:deploy\",\"flow:run\"]}" \
  "$BASIS/api/v1/external/api-keys")
SCHLUESSEL=$(printf '%s' "$ANTWORT" | feld api_key)
KEY_ID=$(printf '%s' "$ANTWORT" | feld key_id)
pruefe 'Wegwerf-Schlüssel mit app:deploy und flow:run' "$([ -n "$SCHLUESSEL" ] && echo ja || echo nein)"
[ -z "$SCHLUESSEL" ] && { echo "$ANTWORT"; exit 1; }

# --- 2. Einspielen, live, zwei Freigaben -------------------------------------------
PAKET=$(baue_paket)
CODE=$(curl -sk -o "$RUMPF_DATEI" -w '%{http_code}' --max-time "$GEDULD" \
  -H "x-api-key: $SCHLUESSEL" -F "paket=@$PAKET" "$BASIS/api/v1/external/apps")
pruefe "$APP in den Teststand" "$(ja_wenn "$CODE" 201)" "HTTP $CODE"
[ "$CODE" != "201" ] && { rumpf; echo; exit 1; }
ruf "schluessel:$SCHLUESSEL" POST "/api/v1/external/apps/$APP/schalten" '{"ziel":"live"}'
pruefe 'live geschaltet' "$(ja_wenn "$CODE" 200)" "HTTP $CODE"

codes=""
for id in "$ID_ADMIN" "$ID_A"; do
  ruf "$TOK" POST /api/freigaben "{\"app_id\":\"$APP\",\"benutzer_id\":$id}"
  codes="$codes $CODE"
  [[ "$CODE" =~ ^20[01]$ ]] && FREIGEGEBEN+=("$id")
done
pruefe "Die App ist $ARASUL_BENUTZER und $A freigegeben" \
  "$([ "${#FREIGEGEBEN[@]}" = 2 ] && echo ja || echo nein)" "HTTP$codes"

if arasul_warte_auf_app "/apps/$APP/api/gesund" 180 "$TOK"; then
  pruefe 'Die App antwortet' ja
else
  pruefe 'Die App antwortet' nein 'Zeitgrenze 180s'
  exit 1
fi

# --- 3. Die Weiche ohne Nein: Oberfläche, Wahl mit Begründung ------------------------------
GRUND="Abnahme J65: der Kronenrand sitzt zu knapp, das ist Laborarbeit"
ruf "$TOK" POST "/apps/$APP/api/einreichen?nummer=21"
if [ "$CODE" = "404" ]; then
  sleep 5
  ruf "$TOK" POST "/apps/$APP/api/einreichen?nummer=21"
fi
LAUF_1=$(rumpf | feld lauf)
pruefe "$ARASUL_BENUTZER reicht Reklamation 21 ein" "$([ -n "$LAUF_1" ] && echo ja || echo nein)" "HTTP $CODE lauf=${LAUF_1:-—}"
[ -z "$LAUF_1" ] && exit 1
warte_auf_status "$LAUF_1" wartend
pruefe 'Der Lauf hält an der Weiche an (wartend)' "$(ja_wenn "$STATUS" wartend)" "status=${STATUS:-—}"
warte_auf_anfrage "$TOK_A" "$LAUF_1"
W1="$ANFRAGE"
pruefe "Die Weiche liegt bei $A, mit labor und praxis und ohne Nein" \
  "$([ -n "$W1" ] && [ "$(printf '%s' "$ZEILE" | python3 -c 'import sys,json; print(",".join(a["name"] for a in json.load(sys.stdin)["ausgaenge"]))' 2>/dev/null)" = 'labor,praxis' ] && echo ja || echo nein)" \
  "anfrage=${W1:-—}"
[ -z "$W1" ] && exit 1

# Ein zweiter Vorgang, damit eine Ja/Nein-Freigabe neben der Weiche steht: Reklamation 22,
# Ausgang Labor per API; der Folge-Flow `labor` stellt die Ja/Nein-Freigabe.
ruf "$TOK" POST "/apps/$APP/api/einreichen?nummer=22"
LAUF_2=$(rumpf | feld lauf)
warte_auf_status "$LAUF_2" wartend
warte_auf_anfrage "$TOK_A" "$LAUF_2"
W2="$ANFRAGE"
ruf "$TOK_A" POST "/api/freigabe-anfragen/$W2/bestaetigen" '{"ausgang":"labor"}'
pruefe 'Vorgang 22: Ausgang Labor ohne Begründung geht weiter (freiwillig)' \
  "$([ "$CODE" = 200 ] && [ -z "$(rumpf | feld data.begruendung)" ] && echo ja || echo nein)" "HTTP $CODE"
ruf "$TOK" POST "/apps/$APP/api/weiter?lauf=$LAUF_2"
FOLGE_2=$(rumpf | feld lauf)
warte_auf_anfrage "$TOK_A" "$FOLGE_2"
JN="$ANFRAGE"
pruefe 'Der Folge-Flow labor stellt eine Ja/Nein-Freigabe' \
  "$([ -n "$JN" ] && [ -z "$(printf '%s' "$ZEILE" | feld ausgaenge)" ] && echo ja || echo nein)" "anfrage=${JN:-—}"

echo "--- Browser: Für Sie von $A ---"
ARASUL_URL="$BASIS" ARASUL_A="$A" ARASUL_A_PASSWORT="$A_PASS" \
  ARASUL_WEICHE="$W1" ARASUL_JANEIN="$JN" ARASUL_AUSGANG=labor ARASUL_BEGRUENDUNG="$GRUND" \
  node "$WURZEL/scripts/test/ausgang-begruendung-ui.mjs"
pruefe 'Oberfläche: kein Ablehnen an der Weiche ohne Nein, Ausgang mit Begründung gewählt' \
  "$(ja_wenn "$?" 0)"
echo "--- Ende Browser ---"

# --- 4. Lesen: Anfrage, Lauf, die App ------------------------------------------------------------
ruf "schluessel:$SCHLUESSEL" GET "/api/v1/external/freigaben?lauf=$LAUF_1"
pruefe 'Die Anfrage nennt Ausgang und Begründung (GET /freigaben)' \
  "$([ "$(rumpf | feld freigaben.0.ausgang)" = labor ] && [ "$(rumpf | feld freigaben.0.begruendung)" = "$GRUND" ] && echo ja || echo nein)" \
  "ausgang=$(rumpf | feld freigaben.0.ausgang)"
ruf "schluessel:$SCHLUESSEL" GET "/api/v1/external/flows/runs/$LAUF_1"
pruefe 'Der Lauf nennt Ausgang und Begründung (ausgang_begruendung)' \
  "$([ "$(rumpf | feld ausgang)" = labor ] && [ "$(rumpf | feld ausgang_begruendung)" = "$GRUND" ] && echo ja || echo nein)" \
  "$(rumpf | feld ausgang_begruendung | cut -c1-40)"
ruf "$TOK" GET "/apps/$APP/api/lauf?lauf=$LAUF_1"
pruefe 'Die App liest die Begründung über die Plattform-API zurück' \
  "$([ "$(rumpf | feld ausgang)" = labor ] && [ "$(rumpf | feld ausgang_begruendung)" = "$GRUND" ] && echo ja || echo nein)" \
  "$(rumpf | feld ausgang_begruendung | cut -c1-40)"

# --- 5. Ja mit Begründung über die API, Ablehnen nach wie vor möglich ------------------------------
ruf "$TOK_A" POST "/api/freigabe-anfragen/$JN/bestaetigen" '{"begruendung":"Abnahme J65: passt so"}'
pruefe 'Ja mit Begründung: die Begründung steht an der Anfrage' \
  "$([ "$CODE" = 200 ] && [ "$(rumpf | feld data.begruendung)" = 'Abnahme J65: passt so' ] && echo ja || echo nein)" "HTTP $CODE"
ruf "$TOK_A" POST "/api/freigabe-anfragen/$W1/ablehnen" '{"begruendung":"zu spät"}'
pruefe 'Eine längst entschiedene Weiche lässt sich nicht noch ablehnen (409)' "$(ja_wenn "$CODE" 409)" "HTTP $CODE"

for paar in "$LAUF_1:Weiche (Oberfläche)" "$LAUF_2:Weiche (API)" "$FOLGE_2:Folge-Flow"; do
  lauf="${paar%%:*}"
  name="${paar#*:}"
  warte_auf_status "$lauf" fertig "$LAUF_GEDULD"
  pruefe "$name: der Lauf geht weiter und endet fertig" "$(ja_wenn "$STATUS" fertig)" "lauf=$lauf status=${STATUS:-—}"
done

# --- 6. Kein drittes Konto, aufräumen -----------------------------------------------------------
KONTEN_NACHHER=$(anzahl_konten)
pruefe 'Kein drittes Konto angelegt (Zahl der Konten unverändert)' \
  "$(ja_wenn "$KONTEN_NACHHER" "$KONTEN_VORHER")" "vorher $KONTEN_VORHER, nachher $KONTEN_NACHHER"
fehl=""
for id in "${FREIGEGEBEN[@]:-}"; do
  [ -n "$id" ] || continue
  ruf "$TOK" DELETE "/api/freigaben/$APP/$id"
  [[ "$CODE" =~ ^20[04]$ ]] || fehl="$fehl $id:$CODE"
done
FREIGEGEBEN=()
pruefe 'Die vergebenen Freigaben sind zurückgenommen' "$([ -z "$fehl" ] && echo ja || echo nein)" "${fehl:-beide}"
ruf "schluessel:$SCHLUESSEL" DELETE "/api/v1/external/apps/$APP?bestaetigung=$APP&dateien=true"
pruefe 'DELETE entfernt die App samt Ordnern' "$(ja_wenn "$CODE" 200)" "HTTP $CODE"
ruf "$TOK" GET "/api/apps/$APP"
pruefe 'Danach kennt das Gerät die App nicht mehr (404)' "$(ja_wenn "$CODE" 404)" "HTTP $CODE"

echo
echo "$gruen von $((gruen + rot)) gruen"
[ "$rot" -eq 0 ] || exit 1
