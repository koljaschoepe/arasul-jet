#!/bin/bash
# =============================================================================
# Abnahme J64: Weiche mit benannten Ausgängen und Entscheider je Stufe
# =============================================================================
# Der Ablauf aus Fremdtest 11 (Dentallabor) mit der Probe-App
# `tests/probe-weiche`, ohne eigenen Code für die Regeln:
#
#   VERWALTUNG  Der Admin setzt je Stufe einen Entscheider
#               (PUT /api/apps/:id/stufen/:stufe/entscheider): Prüfung und
#               Inhaber entscheidet nur $ARASUL_A.
#   WEICHE      $ARASUL_BENUTZER reicht eine Reklamation ein; ihre Freigabe trägt
#               die Ausgänge Labor und Praxis. Ohne Ausgang oder mit einem
#               fremden: 400. Der Einreicher wird abgewiesen und hört, wer dran
#               ist. $ARASUL_A wählt einen Ausgang; er steht an Anfrage und Lauf.
#   FOLGE-FLOW  Die App liest den Ausgang über die Plattform-API und startet je
#               Ausgang einen anderen Flow: Labor -> `labor` (Stufe Inhaber),
#               Praxis -> `praxis`.
#   ENTSCHEIDER Im Zweig Labor wird $ARASUL_BENUTZER, der dort NICHT eingereicht
#               hat, als nicht benannter Nutzer abgewiesen (403, mit dem Namen),
#               auch beim Übernehmen; $ARASUL_A zeichnet.
#   KONTEN      Zwei vorhandene Probekonten; die Zahl der Konten am Gerät ist
#               danach dieselbe wie vorher (kein drittes).
#
# Konten: zwei VORHANDENE Probekonten, nie `admin`, keine neuen. Passwörter
# nur zur Laufzeit, aus Bitwarden:
#
#   ARASUL_URL=https://100.121.244.80 \
#   ARASUL_BENUTZER=probe-admin \
#   ARASUL_PASSWORT="$(geheim get 'Arasul Jet Dashboard, probe-admin (Orin)')" \
#   ARASUL_A=probe-j36-a ARASUL_A_PASSWORT="$(geheim get 'Arasul Orin Probe-Konto probe-j36-a')" \
#   bash scripts/test/weiche-abnahme.sh
#
# WAS ES ANLEGT, RÄUMT ES WEG: die App `probe-weiche-<MMDD>` (samt Image,
# Ordnern, Entscheidern je Stufe), ihre Freigaben an die zwei Konten, den
# Wegwerf-Schlüssel.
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
APP="${ARASUL_WEICHE_APP:-probe-weiche-$STEMPEL}"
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
m["name"] = "Probe: Weiche (%s)" % kennung.rsplit("-", 1)[-1]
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

echo "=== Abnahme J64: Weiche und Entscheider je Stufe, $APP gegen $BASIS ==="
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
benutzer_feld() {
  rumpf | python3 -c 'import sys,json
d = json.load(sys.stdin)["data"]
print(next((str(b[sys.argv[2]]) for b in d if b["username"] == sys.argv[1]), ""))' "$1" "$2"
}
ID_ADMIN=$(benutzer_feld "$ARASUL_BENUTZER" id)
ID_A=$(benutzer_feld "$A" id)
ROLLE_A=$(benutzer_feld "$A" role)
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
  -d "{\"name\":\"Abnahme J64 Weiche ($APP)\",\"allowed_endpoints\":[\"app:deploy\",\"flow:run\"]}" \
  "$BASIS/api/v1/external/api-keys")
SCHLUESSEL=$(printf '%s' "$ANTWORT" | feld api_key)
KEY_ID=$(printf '%s' "$ANTWORT" | feld key_id)
pruefe 'Wegwerf-Schlüssel mit app:deploy und flow:run' "$([ -n "$SCHLUESSEL" ] && echo ja || echo nein)"
[ -z "$SCHLUESSEL" ] && { echo "$ANTWORT"; exit 1; }

# --- 2. Einspielen, live, zwei Freigaben -------------------------------------------
PAKET=$(baue_paket)
CODE=$(curl -sk -o "$RUMPF_DATEI" -w '%{http_code}' --max-time "$GEDULD" \
  -H "x-api-key: $SCHLUESSEL" -F "paket=@$PAKET" "$BASIS/api/v1/external/apps")
pruefe "$APP in den Teststand (drei Flows, einer mit Weiche)" "$(ja_wenn "$CODE" 201)" "HTTP $CODE"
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

# --- 3. Verwaltung: Entscheider je Stufe ----------------------------------------------
ruf "$TOK" GET "/api/apps/$APP/stufen"
STUFEN=$(rumpf | python3 -c 'import sys,json; print(",".join(s["stufe"] for s in json.load(sys.stdin)["data"]["stufen"]))' 2>/dev/null)
pruefe 'GET /stufen nennt Prüfung und Inhaber' "$(ja_wenn "$STUFEN" 'pruefung,inhaber')" "$STUFEN"
pruefe '… ohne Entscheider (jeder im Kreis)' \
  "$(rumpf | python3 -c 'import sys,json; print("ja" if all(s.get("entscheider", "x") is None for s in json.load(sys.stdin)["data"]["stufen"]) else "nein")' 2>/dev/null)"
if [ "$ROLLE_A" != admin ]; then
  ruf "$TOK_A" PUT "/api/apps/$APP/stufen/inhaber/entscheider" "{\"benutzer_id\":$ID_A}"
  pruefe "$A (Mitarbeiter) setzt keinen Entscheider (403)" "$(ja_wenn "$CODE" 403)" "HTTP $CODE"
fi
ruf "$TOK" PUT "/api/apps/$APP/stufen/inhaber/entscheider" '{"benutzer_id":999999}'
pruefe 'Entscheider ohne Zugang zur App: 400' "$(ja_wenn "$CODE" 400)" "HTTP $CODE"
ruf "$TOK" PUT "/api/apps/$APP/stufen/inhaber/entscheider" "{\"benutzer_id\":$ID_A,\"rolle\":\"admin\"}"
pruefe 'Person UND Rolle zugleich: 400' "$(ja_wenn "$CODE" 400)" "HTTP $CODE"
for stufe in pruefung inhaber; do
  ruf "$TOK" PUT "/api/apps/$APP/stufen/$stufe/entscheider" "{\"benutzer_id\":$ID_A}"
  pruefe "Stufe $stufe: Entscheider $A" "$(ja_wenn "$(rumpf | feld data.entscheider.username)" "$A")" "HTTP $CODE"
done
ruf "$TOK" GET "/api/apps/$APP/stufen"
pruefe 'GET /stufen nennt je Stufe den Entscheider, ohne Hinweis' \
  "$(rumpf | python3 -c 'import sys,json; d=json.load(sys.stdin)["data"]["stufen"]; print("ja" if all((s.get("entscheider") or {}).get("username")==sys.argv[1] and s["hinweis"] is None for s in d) else "nein")' "$A" 2>/dev/null)"

# --- 4. Erster Vorgang: Weiche, Ausgang Labor -------------------------------------------
ruf "$TOK" POST "/apps/$APP/api/einreichen?nummer=12"
if [ "$CODE" = "404" ]; then
  sleep 5
  ruf "$TOK" POST "/apps/$APP/api/einreichen?nummer=12"
fi
LAUF_1=$(rumpf | feld lauf)
pruefe "$ARASUL_BENUTZER reicht Reklamation 12 ein" "$([ -n "$LAUF_1" ] && echo ja || echo nein)" "HTTP $CODE lauf=${LAUF_1:-—} $(rumpf | feld fehler | cut -c1-80)"
[ -z "$LAUF_1" ] && exit 1
warte_auf_status "$LAUF_1" wartend
pruefe 'Der Lauf hält an der Weiche an (wartend)' "$(ja_wenn "$STATUS" wartend)" "status=${STATUS:-—}"

warte_auf_anfrage "$TOK_A" "$LAUF_1"
W1="$ANFRAGE"
pruefe "Die Weiche liegt bei $A (Entscheider der Stufe Prüfung)" \
  "$([ -n "$W1" ] && [ "$(printf '%s' "$ZEILE" | feld liegt_bei)" = "$A" ] && echo ja || echo nein)" "anfrage=${W1:-—}"
pruefe '… mit den Ausgängen labor und praxis' \
  "$(ja_wenn "$(printf '%s' "$ZEILE" | python3 -c 'import sys,json; print(",".join(a["name"] for a in json.load(sys.stdin)["ausgaenge"]))' 2>/dev/null)" 'labor,praxis')"
pruefe '… und dem Entscheider der Stufe' \
  "$(ja_wenn "$(printf '%s' "$ZEILE" | feld stufe_entscheider.konto)" "$A")"
in_liste "$TOK" /api/freigabe-anfragen "$LAUF_1"
H1="$HAT"
in_liste "$TOK" /api/freigabe-anfragen/bei-anderen "$LAUF_1"
pruefe "$ARASUL_BENUTZER (Einreicher) sieht sie weder unter „Für Sie“ noch „bei anderen“" \
  "$([ "$H1" = nein ] && [ "$HAT" = nein ] && echo ja || echo nein)"

ruf "$TOK" POST "/api/freigabe-anfragen/$W1/bestaetigen" '{"ausgang":"labor"}'
MELDUNG=$(rumpf | feld error.message)
pruefe "$ARASUL_BENUTZER wählt einen Ausgang: 403, und hört, wer dran ist" \
  "$([ "$CODE" = 403 ] && [ "$(enthaelt "$MELDUNG" "Entscheiden kann: $A")" = ja ] && echo ja || echo nein)" \
  "HTTP $CODE $MELDUNG"
ruf "$TOK_A" POST "/api/freigabe-anfragen/$W1/bestaetigen" '{}'
pruefe "$A bestätigt ohne Ausgang: 400 mit den möglichen" \
  "$([ "$CODE" = 400 ] && [ "$(enthaelt "$(rumpf | feld error.message)" 'labor, praxis')" = ja ] && echo ja || echo nein)" \
  "HTTP $CODE $(rumpf | feld error.message | cut -c1-80)"
ruf "$TOK_A" POST "/api/freigabe-anfragen/$W1/bestaetigen" '{"ausgang":"werkstatt"}'
pruefe "$A wählt einen Ausgang, den es nicht gibt: 400" "$(ja_wenn "$CODE" 400)" \
  "HTTP $CODE $(rumpf | feld error.message | cut -c1-80)"
ruf "$TOK_A" POST "/api/freigabe-anfragen/$W1/bestaetigen" '{"ausgang":"labor"}'
pruefe "$A wählt den Ausgang Labor" \
  "$([ "$CODE" = 200 ] && [ "$(rumpf | feld data.ausgang)" = labor ] && echo ja || echo nein)" "HTTP $CODE"

ruf "$TOK" GET "/apps/$APP/api/lauf?lauf=$LAUF_1"
pruefe 'Die App liest den Ausgang am Lauf über die Plattform-API' \
  "$(ja_wenn "$(rumpf | feld ausgang)" labor)" "ausgang=$(rumpf | feld ausgang)"

ruf "$TOK" POST "/apps/$APP/api/weiter?lauf=$LAUF_1"
FOLGE_1=$(rumpf | feld lauf)
pruefe 'Die App startet je Ausgang den Folge-Flow: labor' \
  "$([ "$(rumpf | feld flow)" = labor ] && [ -n "$FOLGE_1" ] && echo ja || echo nein)" \
  "HTTP $CODE flow=$(rumpf | feld flow) lauf=${FOLGE_1:-—}"

# --- 5. Zweig Labor: nur der benannte Entscheider zeichnet --------------------------------
warte_auf_anfrage "$TOK_A" "$FOLGE_1"
L1="$ANFRAGE"
pruefe "Die Freigabe der Stufe Inhaber liegt bei $A" \
  "$([ -n "$L1" ] && [ "$(printf '%s' "$ZEILE" | feld stufe)" = inhaber ] && [ "$(printf '%s' "$ZEILE" | feld liegt_bei)" = "$A" ] && echo ja || echo nein)" \
  "anfrage=${L1:-—}"
pruefe '… aus dem Folge-Flow labor' \
  "$([ "$(printf '%s' "$ZEILE" | feld flow_name)" = labor ] && [ "$(enthaelt "$(printf '%s' "$ZEILE" | feld titel)" 'Labor:')" = ja ] && echo ja || echo nein)" \
  "$(printf '%s' "$ZEILE" | feld titel | cut -c1-60)"
in_liste "$TOK" /api/freigabe-anfragen/bei-anderen "$FOLGE_1"
pruefe "$ARASUL_BENUTZER sieht sie nicht einmal „bei anderen“" "$(ja_wenn "$HAT" nein)"
ruf "$TOK" POST "/api/freigabe-anfragen/$L1/bestaetigen" '{}'
MELDUNG=$(rumpf | feld error.message)
pruefe "$ARASUL_BENUTZER (nicht benannt, nicht Einreicher) entscheidet: 403 mit dem Namen" \
  "$([ "$CODE" = 403 ] && [ "$(enthaelt "$MELDUNG" "entscheidet nur $A")" = ja ] && echo ja || echo nein)" \
  "HTTP $CODE $MELDUNG"
ruf "$TOK" POST "/api/freigabe-anfragen/$L1/uebernehmen" '{}'
pruefe "… übernimmt: 403" "$(ja_wenn "$CODE" 403)" "HTTP $CODE"
ruf "$TOK" POST "/api/freigabe-anfragen/$L1/ablehnen" '{"begruendung":"Abnahme J64"}'
pruefe "… lehnt ab: 403" "$(ja_wenn "$CODE" 403)" "HTTP $CODE"
ruf "$TOK_A" POST "/api/freigabe-anfragen/$L1/bestaetigen" '{}'
pruefe "$A zeichnet als benannter Entscheider" "$(ja_wenn "$CODE" 200)" "HTTP $CODE"

# --- 6. Zweiter Vorgang: Ausgang Praxis, anderer Folge-Flow ----------------------------------
ruf "$TOK" POST "/apps/$APP/api/einreichen?nummer=13"
LAUF_2=$(rumpf | feld lauf)
warte_auf_status "$LAUF_2" wartend
pruefe "$ARASUL_BENUTZER reicht Reklamation 13 ein, der Lauf hält an" "$(ja_wenn "$STATUS" wartend)" "lauf=${LAUF_2:-—}"
warte_auf_anfrage "$TOK_A" "$LAUF_2"
W2="$ANFRAGE"
ruf "$TOK_A" POST "/api/freigabe-anfragen/$W2/bestaetigen" '{"ausgang":"Praxis"}'
pruefe "$A wählt mit dem Wort „Praxis“, das Gerät schreibt die Kennung" \
  "$([ "$CODE" = 200 ] && [ "$(rumpf | feld data.ausgang)" = praxis ] && echo ja || echo nein)" "HTTP $CODE"
ruf "$TOK" POST "/apps/$APP/api/weiter?lauf=$LAUF_2"
FOLGE_2=$(rumpf | feld lauf)
pruefe 'Die App startet für Praxis einen anderen Folge-Flow: praxis' \
  "$([ "$(rumpf | feld flow)" = praxis ] && [ -n "$FOLGE_2" ] && echo ja || echo nein)" \
  "HTTP $CODE flow=$(rumpf | feld flow) lauf=${FOLGE_2:-—}"
warte_auf_anfrage "$TOK" "$FOLGE_2"
P2="$ANFRAGE"
pruefe '… dessen Freigabe aus dem Flow praxis kommt, ohne Stufe' \
  "$([ "$(printf '%s' "$ZEILE" | feld flow_name)" = praxis ] && [ -z "$(printf '%s' "$ZEILE" | feld stufe)" ] && echo ja || echo nein)" \
  "$(printf '%s' "$ZEILE" | feld titel | cut -c1-60)"
ruf "$TOK" POST "/api/freigabe-anfragen/$P2/ablehnen" '{"begruendung":"Abnahme J64: der Zweig Praxis ist belegt"}'
pruefe "$ARASUL_BENUTZER beendet den Zweig Praxis (ohne Stufe entscheidet jeder im Kreis)" "$(ja_wenn "$CODE" 200)" "HTTP $CODE"

# --- 7. Die Läufe laufen nach der Entscheidung weiter ------------------------------------------
for paar in "$LAUF_1:Weiche Labor" "$FOLGE_1:Zweig Labor" "$LAUF_2:Weiche Praxis"; do
  lauf="${paar%%:*}"
  name="${paar#*:}"
  warte_auf_status "$lauf" fertig "$LAUF_GEDULD"
  pruefe "$name: der Lauf geht nach der Entscheidung weiter und endet fertig" \
    "$(ja_wenn "$STATUS" fertig)" "lauf=$lauf status=${STATUS:-—}"
done

# --- 8. Kein drittes Konto, aufräumen -------------------------------------------------------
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
