#!/bin/bash
# =============================================================================
# Abnahme des Abos am Geraet (Auftrag abo-lizenzdatei, J63, 30.11.2026)
# =============================================================================
# Die Zusage: "Eine signierte Datei mit Firma, Laufzeit und unbegrenzt Apps und
# Nutzern schaltet das Geraet frei; falsche Signatur und fremde Firma aendern
# nichts; nach Ablauf 30 Tage Nachfrist mit Hinweis, danach nur lesen."
#
# DER ABLAUF
#   1. Die Lizenz, die am Geraet liegt, wird ueber SSH gelesen und in einer
#      Variablen dieses Prozesses gehalten (sie ist kein Geheimnis, nur eine
#      Unterschrift fuer dieses Geraet). Am Ende kommt sie IMMER zurueck, auch
#      nach einem Fehler; liegt keine, wird die Probe-Lizenz entfernt.
#   2. Abo fuer dieses Geraet, ein Jahr: freigeschaltet, Firma, Laufzeit,
#      unbegrenzt, nicht nur lesen; `lizenz-geraet.sh status` nennt `abo`.
#   3. Fremde Firma (an ein anderes Geraet gebunden) und falsche Signatur:
#      400, und das Abo aus 2 bleibt.
#   4. Seit 5 Tagen abgelaufen: Nachfrist, das Geraet arbeitet weiter.
#   5. Seit 31 Tagen abgelaufen: einspielen geht nicht ("verlaengert
#      nichts"); ueber SSH direkt in den Mount gelegt: nur lesen. Lesen geht,
#      schreiben endet mit 403 NUR_LESEN (Verwaltung, `/v1`, Forward-Auth
#      einer App); eine neue Datei ueber `activate` geht trotzdem und hebt den
#      Zustand sofort auf. Dieses Fenster dauert Sekunden.
#   6. In demselben Fenster (J74): die Datei ueber `lizenz-geraet.sh entfernen`
#      und von Hand weg, und eine abgelaufene Datei mit fremder Kennung (so
#      liest sie sich, wenn sich die des Geraets aendert): bleibt nur lesen.
#
# NUR AUF EINEM GERAET MIT GUELTIGER LIZENZ. Das Geraet merkt sich ein Abo, also
# bliebe eines ohne Lizenz nach dieser Abnahme nur lesend. Ohne: Abbruch.
# Auch danach steht das Probe-Abo (ein Jahr) in `lizenz_stand`, solange die
# Lizenz von vorher keines ist; es zaehlt erst, wenn diese fehlt.
#
# Der private Schluessel bleibt am Mac (`lizenz-signieren.js`, Bitwarden oder
# Schluesselbund). Proben nur als probe-admin.
#
# Aufruf (vom Mac des Inhabers):
#   ARASUL_URL=https://100.121.244.80 ARASUL_BENUTZER=probe-admin \
#   ARASUL_PASSWORT="$(geheim get 'Arasul Jet Dashboard, probe-admin (Orin)')" \
#   ARASUL_SSH=jetson ARASUL_VERZEICHNIS=arasul-0.8.17 \
#   bash scripts/test/abo-lizenz-abnahme.sh
#
# Rueckgabe 0, wenn jede Pruefung gruen war, sonst 1.
# =============================================================================
set -uo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=scripts/test/anmeldung.sh
source "$WURZEL/scripts/test/anmeldung.sh"

BASIS="$ARASUL_URL"
SSH_ZIEL="${ARASUL_SSH:-jetson}"
VERZEICHNIS="${ARASUL_VERZEICHNIS:-}"
SIGNIEREN="$WURZEL/scripts/util/lizenz-signieren.js"
FIRMA="Probe Abo J63 GmbH"
LIZENZ_IM_CONTAINER=/arasul/lizenz/license.key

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
enthaelt() { case "$1" in *"$2"*) echo ja ;; *) echo nein ;; esac; }

RUMPF_DATEI="$(mktemp)"
CODE=""
ruf() {
  local verb="$1" pfad="$2" daten="${3:-}"
  shift 3 2>/dev/null || shift $#
  if [ -n "$daten" ]; then
    CODE=$(curl -sk -o "$RUMPF_DATEI" -w '%{http_code}' -X "$verb" --max-time 60 \
      -H "authorization: Bearer $TOK" -H 'content-type: application/json' "$@" \
      --data-binary @- "$BASIS$pfad" <<<"$daten")
  else
    CODE=$(curl -sk -o "$RUMPF_DATEI" -w '%{http_code}' -X "$verb" --max-time 60 \
      -H "authorization: Bearer $TOK" "$@" "$BASIS$pfad")
  fi
}
rumpf() { cat "$RUMPF_DATEI" 2>/dev/null; }
feld() {
  python3 -c 'import sys,json
try: d = json.load(sys.stdin)
except Exception: print(""); raise SystemExit
for k in sys.argv[1].split("."):
    d = d.get(k) if isinstance(d, dict) else None
    if d is None: break
print("" if d is None else (d if isinstance(d,(str,int,float)) else json.dumps(d)))' "$1" 2>/dev/null
}
koerper() { LIZENZ="$1" python3 -c 'import json,os; print(json.dumps({"licenseKey": os.environ["LIZENZ"]}))'; }
einspielen() { ruf POST /api/license/activate "$(koerper "$1")"; }
signiere() { node "$SIGNIEREN" --abo --kunde "$FIRMA" "$@" 2>/dev/null; }
am_geraet() { ssh -o BatchMode=yes "$SSH_ZIEL" "$@"; }

if ! arasul_geraet_erreichbar "$BASIS"; then
  echo "Kein Geraet unter $BASIS."
  exit 1
fi

echo "=== Abnahme des Abos (J63) gegen $BASIS ==="
echo
TOK=$(arasul_token)
pruefe 'Anmeldung als Administrator' "$([ -n "$TOK" ] && echo ja || echo nein)" \
  "$(if [ -n "${ARASUL_TOKEN:-}" ]; then echo 'geteilter Token'; else echo "HTTP $(arasul_anmeldecode)"; fi)"
[ -z "$TOK" ] && exit 1

# --- 1. Die Lizenz, die schon liegt ------------------------------------------
VORHER=$(am_geraet "docker exec dashboard-backend cat $LIZENZ_IM_CONTAINER 2>/dev/null" | tr -d '\r\n')
ruf GET /api/license/info
STUFE_VORHER=$(rumpf | feld tier)
BIS_VORHER=$(rumpf | feld expiresAt)
pruefe 'Die Lizenz am Geraet ist gesichert (oder es liegt keine)' \
  "$(if [ -n "$VORHER" ] || [ "$STUFE_VORHER" = community ]; then echo ja; else echo nein; fi)" \
  "Stufe=$STUFE_VORHER, bis=${BIS_VORHER:-—}, ${#VORHER} Zeichen"
if [ -z "$VORHER" ] && [ "$STUFE_VORHER" != community ]; then
  echo "Die Lizenz am Geraet liess sich nicht lesen; ohne Rueckweg keine Abnahme."
  exit 1
fi
if [ -z "$VORHER" ] || [ "$(rumpf | feld valid)" != True ] || [ "$(rumpf | feld graceMode)" = True ]; then
  echo "Am Geraet liegt keine laufende Lizenz. Es merkt sich das Probe-Abo und bliebe"
  echo "danach nur lesend (J74); diese Abnahme laeuft nur auf einem Geraet mit Lizenz."
  rm -f "$RUMPF_DATEI"
  exit 1
fi

aufraeumen() {
  if [ -n "$VORHER" ]; then
    einspielen "$VORHER"
    ruf GET /api/license/info
    local stufe bis lesen
    stufe=$(rumpf | feld tier)
    bis=$(rumpf | feld expiresAt)
    lesen=$(rumpf | feld nurLesen)
    pruefe 'Die Lizenz von vorher gilt wieder' \
      "$(if [ "$stufe" = "$STUFE_VORHER" ] && [ "$bis" = "$BIS_VORHER" ] && [ "$lesen" = "False" ]; then echo ja; else echo nein; fi)" \
      "Stufe=$stufe, bis=$bis, nurLesen=$lesen"
  else
    ruf DELETE /api/license
    ruf GET /api/license/info
    pruefe 'Danach wieder community' "$(ja_wenn "$(rumpf | feld tier)" community)"
  fi
  rm -f "$RUMPF_DATEI"
  echo
  if [ "$rot" = "0" ]; then
    echo "$gruen von $gruen gruen"
  else
    echo "$gruen von $((gruen + rot)) gruen, $rot rot"
  fi
}
trap aufraeumen EXIT

ruf GET /api/license/fingerprint
GERAET=$(rumpf | feld hardwareFingerprint)
pruefe 'Fingerabdruck des Geraets' "$([ -n "$GERAET" ] && echo ja || echo nein)" "$GERAET"
[ -z "$GERAET" ] && exit 1
BIS=$(python3 -c 'import datetime; print((datetime.date.today()+datetime.timedelta(days=365)).isoformat())')

# --- 2. Abo, ein Jahr ------------------------------------------------------
ABO=$(signiere --geraet "$GERAET" --bis "$BIS")
pruefe 'Das Werkzeug signiert ein Abo fuer dieses Geraet' "$([ -n "$ABO" ] && echo ja || echo nein)" "${#ABO} Zeichen"
[ -z "$ABO" ] && exit 1
einspielen "$ABO"
pruefe 'Das Abo wird angenommen' "$(ja_wenn "$CODE" 200)" "HTTP $CODE $(rumpf | feld error.message)"
ruf GET /api/license/info
pruefe 'info: Abo, Firma, gueltig bis, unbegrenzt, nicht nur lesen' \
  "$(if [ "$(rumpf | feld art)" = abo ] && [ "$(rumpf | feld customer)" = "$FIRMA" ] &&
    [ "$(rumpf | feld expiresAt)" = "${BIS}T23:59:59.000Z" ] &&
    [ "$(rumpf | feld features.maxApps)" = -1 ] && [ "$(rumpf | feld features.maxUsers)" = -1 ] &&
    [ "$(rumpf | feld nurLesen)" = False ]; then echo ja; else echo nein; fi)" \
  "art=$(rumpf | feld art), bis=$(rumpf | feld expiresAt), ab=$(rumpf | feld issuedAt)"
if [ -n "$VERZEICHNIS" ]; then
  STATUS=$(am_geraet "cd ~/$VERZEICHNIS && ./scripts/util/lizenz-geraet.sh status")
  pruefe 'lizenz-geraet.sh status nennt das Abo' "$(enthaelt "$STATUS" '"art":"abo"')" "$STATUS"
fi

# --- 3. Fremde Firma und falsche Signatur ------------------------------------
FREMD=$(signiere --geraet "ffffffffffffffffffffffffffffffff" --bis "$BIS")
einspielen "$FREMD"
pruefe 'Fremde Firma (anderes Geraet): 400 mit Grund' \
  "$(if [ "$CODE" = 400 ] && [ "$(enthaelt "$(rumpf)" 'anderen Gerät')" = ja ]; then echo ja; else echo nein; fi)" \
  "HTTP $CODE, $(rumpf | feld error.message)"
FALSCH="$(printf '%s' "${ABO%%.*}" | tr 'A-Za-z' 'B-ZAb-za').${ABO#*.}"
einspielen "$FALSCH"
pruefe 'Falsche Signatur: 400' "$(ja_wenn "$CODE" 400)" "$(rumpf | feld error.message)"
ruf GET /api/license/info
pruefe 'und das Abo von vorhin gilt weiter' "$(ja_wenn "$(rumpf | feld customer)/$(rumpf | feld valid)" "$FIRMA/True")"

# --- 4. Nachfrist ---------------------------------------------------------------
einspielen "$(signiere --geraet "$GERAET" --abgelaufen-seit 5)"
ruf GET /api/license/info
pruefe 'Seit 5 Tagen abgelaufen: Nachfrist, das Geraet arbeitet weiter, mit Hinweis' \
  "$(if [ "$(rumpf | feld graceMode)" = True ] && [ "$(rumpf | feld nurLesen)" = False ] &&
    [ "$(enthaelt "$(rumpf | feld warning)" 'nur zum Lesen')" = ja ]; then echo ja; else echo nein; fi)" \
  "$(rumpf | feld warning)"

# --- 5. Nur lesen ---------------------------------------------------------------
ALT=$(signiere --geraet "$GERAET" --abgelaufen-seit 31)
einspielen "$ALT"
pruefe 'Eine seit 31 Tagen abgelaufene Datei laesst sich nicht einspielen' \
  "$(if [ "$CODE" = 400 ] && [ "$(enthaelt "$(rumpf)" 'verlängert nichts')" = ja ]; then echo ja; else echo nein; fi)" \
  "$(rumpf | feld error.message)"
printf '%s' "$ALT" | am_geraet "docker exec -i dashboard-backend sh -c 'cat > $LIZENZ_IM_CONTAINER'"
ruf GET /api/license/info
pruefe 'Liegt sie trotzdem da: nur lesen' "$(ja_wenn "$(rumpf | feld nurLesen)" True)" "$(rumpf | feld error)"
ruf GET /api/apps
# Eine Probe-App mit laufendem Backend im Livestand: an ihr wird der echte Weg
# gemessen, Traefik mit Forward-Auth. Nie eine App mit echten Daten.
APP=$(rumpf | python3 -c 'import sys,json
try:
    for a in json.load(sys.stdin).get("data") or []:
        b = ((a.get("staende") or {}).get("live") or {}).get("backend") or {}
        if a.get("id","").startswith("probe-") and b.get("laeuft"):
            print(a["id"]); break
except Exception: pass')
pruefe 'Lesen geht: GET /api/apps' "$(ja_wenn "$CODE" 200)"
ruf POST /api/benutzer '{}'
pruefe 'Schreiben in der Verwaltung: 403 NUR_LESEN' \
  "$(ja_wenn "$CODE/$(rumpf | feld error.code)" 403/NUR_LESEN)" "HTTP $CODE"
ruf POST /v1/chat/completions '{}'
pruefe 'Schreiben ueber /v1: 403 NUR_LESEN' "$(ja_wenn "$CODE/$(rumpf | feld error.code)" 403/NUR_LESEN)"
# Von aussen setzt Traefik `X-Forwarded-Method` selbst; ein mitgeschickter
# Kopf zaehlt nicht. Also wirklich schreibend an das Backend der App: die
# Forward-Auth haelt die Anfrage an, bevor sie die App erreicht.
if [ -n "$APP" ]; then
  ruf POST "/apps/$APP/api/abo-abnahme-probe" '{}'
  pruefe "Schreiben an das Backend der App $APP: 403 NUR_LESEN von der Forward-Auth" \
    "$(ja_wenn "$CODE/$(rumpf | feld error.code)" 403/NUR_LESEN)" "HTTP $CODE"
  ruf GET "/apps/$APP/api/abo-abnahme-probe"
  pruefe "Lesen an derselben App kommt an der Forward-Auth vorbei" \
    "$(if [ "$(rumpf | feld error.code)" != NUR_LESEN ]; then echo ja; else echo nein; fi)" "HTTP $CODE"
else
  pruefe 'Eine Probe-App mit laufendem Backend fuer die Forward-Auth' nein
fi
# --- 6. Ohne passende Datei (J74) ------------------------------------------------
bleibt_nur_lesend() {
  ruf GET /api/license/info
  local lesen firma
  lesen=$(rumpf | feld nurLesen)
  firma=$(rumpf | feld customer)
  ruf POST /api/benutzer '{}'
  pruefe "$1: bleibt nur lesen, Schreiben 403 NUR_LESEN" \
    "$(ja_wenn "$lesen/$firma/$CODE/$(rumpf | feld error.code)" "True/$FIRMA/403/NUR_LESEN")" \
    "nurLesen=$lesen, HTTP $CODE"
}
if [ -n "$VERZEICHNIS" ]; then
  ENTFERNT=$(am_geraet "cd ~/$VERZEICHNIS && ./scripts/util/lizenz-geraet.sh entfernen")
  pruefe 'lizenz-geraet.sh entfernen nimmt die Datei und meldet nur lesen' \
    "$(if [ "$(enthaelt "$ENTFERNT" '"entfernt":true')" = ja ] &&
      [ "$(enthaelt "$ENTFERNT" '"nurLesen":true')" = ja ]; then echo ja; else echo nein; fi)" "$ENTFERNT"
fi
am_geraet "docker exec dashboard-backend rm -f $LIZENZ_IM_CONTAINER"
bleibt_nur_lesend 'Datei entfernt'
signiere --geraet "ffffffffffffffffffffffffffffffff" --abgelaufen-seit 31 |
  am_geraet "docker exec -i dashboard-backend sh -c 'cat > $LIZENZ_IM_CONTAINER'"
bleibt_nur_lesend 'Abgelaufene Datei mit anderer Geraetekennung'
einspielen "$ABO"
pruefe 'Eine neue Datei geht auch im Zustand nur lesen' "$(ja_wenn "$CODE" 200)"
ruf GET /api/license/info
pruefe 'und hebt ihn sofort auf' "$(ja_wenn "$(rumpf | feld nurLesen)" False)"

trap - EXIT
aufraeumen
[ "$rot" = "0" ]
