#!/bin/bash
# =============================================================================
# ARASUL PLATFORM - Werksreset des Geraets
# =============================================================================
# Macht aus einem benutzten Geraet ein leeres: vor Rueckgabe, Verkauf oder einem
# neuen Kunden. Danach laeuft `./install.sh` -- und sonst nichts.
#
#   sudo bash scripts/setup/factory-reset.sh                  von Hand, mit Rueckfragen
#   factory-reset.sh --weitergabe [--mit-modellen]            vom Backend (J81)
#
# ZWEI REGELN, und beide kommen aus einer Messung am Orin vom 28.08.2026:
#
#   1. EIN WERKSRESET INSTALLIERT NICHTS. Bis dahin rief dieses Skript zum
#      Schluss die Voreinrichtung und zog ein Modell gegen einen `llm-service`,
#      der gerade erst startete. Ein Reset, der schon halb installiert, ist eine
#      zweite Installation, die von der ersten abweicht.
#
#   2. EIN WERKSRESET RAEUMT ALLES EIGENE WEG, auch was `docker compose down`
#      nicht kennt: JEDEN Container des Projekts, dessen Name mit `arasul-`
#      beginnt oder der ein Etikett `arasul.*` traegt, die am Geraet gebauten
#      App-Images und JEDES Volume dieses Geraets, auch aus frueheren
#      Projektnamen. Genau die trugen am Orin die Datenbank des vorigen Kunden
#      in die naechste Installation.
#
# DREI WEITERE SEIT J81 (01.01.2027):
#
#   3. ER MISST NACH. Gemeldet wird nicht, was das Skript versucht hat, sondern
#      was danach wirklich weg ist. Deshalb haelt ein Fehler im Loeschteil nicht
#      an: der Rest soll trotzdem gehen, und der Bericht nennt, was blieb
#      (`WEITERGABE-BERICHT.txt` im Installationsordner, Rueckgabe 1).
#
#   4. KOPIEN AUSSERHALB BLEIBEN: der angesteckte Datentraeger und das Ziel
#      ausser Haus. Geloescht wird nur der Zugang dorthin.
#
#   5. `--weitergabe` ist der Knopf in der Verwaltung. Das Backend hat Name und
#      Passwort geprueft und startet das Skript ueber einen Hilfscontainer am
#      Host (`services/werksreset/weitergabe.js`). Backend und Traefik bleiben
#      bis zuletzt stehen, damit der gemessene Bericht im Browser ankommt; dann
#      gehen auch sie.
#
# Was bleibt: die KI-Modelle. Sie sind Gigabytes und enthalten keine
# Kundendaten. Ihre Volumes werden nicht angefasst; `--mit-modellen` nimmt auch
# sie mit.
# =============================================================================

set -euo pipefail

ROT='\033[0;31m'
GRUEN='\033[0;32m'
GELB='\033[1;33m'
FETT='\033[1m'
AUS='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

cd "$PROJECT_ROOT"

WEITERGABE=false
MIT_MODELLEN=false
for argument in "$@"; do
  case "$argument" in
    --weitergabe) WEITERGABE=true ;;
    --mit-modellen) MIT_MODELLEN=true ;;
    *)
      echo "Unbekannt: $argument (erlaubt: --weitergabe, --mit-modellen)" >&2
      exit 2
      ;;
  esac
done

# Die Volumes dieses Geraets und welche davon Modelle sind: `arasul_volumes`
# und `modell_volumes` stehen in `scripts/lib/installation.sh`, weil der
# Installer dieselben Modelle nach dem Reset als Modelle erkennen muss und
# nicht als Daten eines fremden Geraets (J35). Eine Liste, zwei Leser.
# shellcheck source=../lib/installation.sh
source "${PROJECT_ROOT}/scripts/lib/installation.sh"

BERICHT="${PROJECT_ROOT}/WEITERGABE-BERICHT.txt"
# Was den Bericht im Browser zeigt, und der Container, in dem dieses Skript
# selbst steckt (Namen wie in compose.app.yaml, compose.core.yaml, weitergabe.js).
ANZEIGE='dashboard-backend reverse-proxy'
HELFER='arasul-weitergabe'
EHRLICH='Gelöscht heißt nicht überschrieben: Auf einer SSD lassen sich Reste mit Spezialwerkzeug teils noch lesen, wenn der Datenträger nicht verschlüsselt war. Wer das ausschließen muss, löscht die SSD mit dem Werkzeug des Herstellers oder baut sie aus.'

if [ "$WEITERGABE" = true ]; then
  [ "$(id -u)" -eq 0 ] || { echo "--weitergabe braucht root." >&2; exit 2; }
else

echo -e "${ROT}${FETT}"
echo "============================================"
echo "  ARASUL WERKSRESET"
echo "============================================"
echo -e "${AUS}"
echo "  Dies loescht ALLE Kundendaten auf diesem Geraet:"
echo "    - Datenbank samt Aenderungsprotokollen (Personen, Laeufe, Einstellungen)"
echo "    - Firmenordner mit allen Dateien"
echo "    - Sicherungen auf dem Geraet und den Zugang zum Ziel ausser Haus"
echo "    - Alle Container dieses Geraets (Name arasul-*, Etikett arasul.*)"
echo "    - Apps: Dateien und die am Geraet gebauten Images"
echo "    - Konfiguration (.env, Geraete-CA und Zertifikate, SSH-Keys), Lizenz"
echo "    - Terminal-Nutzer (ara-<id>) mit ihren Ordnern"
echo "    - Logs und Cache"
echo ""
echo "  Folgendes bleibt erhalten:"
echo "    - Kopien auf Datentraegern und am Ziel ausser Haus"
echo "    - Docker Images der Plattform"
[ "$MIT_MODELLEN" = true ] || echo "    - KI-Modelle (Ollama und Embeddings)"
echo "    - Betriebssystem: Benutzerkonten, SSH-Zugaenge, Tailscale, Systemprotokoll"
echo ""
echo "  $EHRLICH" | fold -s -w 76 | sed '2,$s/^/  /'
echo ""
echo -e "  ${GELB}Diese Aktion kann NICHT rueckgaengig gemacht werden!${AUS}"
echo ""
read -rp "  Zum Fortfahren 'ja' eingeben: " CONFIRM
if [ "$CONFIRM" != "ja" ]; then
  echo "Abgebrochen."
  exit 1
fi

# -----------------------------------------------------------------------------
# Der Wiederherstellungscode (J37, 02.10.2026)
# -----------------------------------------------------------------------------
# `config/secrets/` wird gleich geloescht, und mit ihm der Sicherungsschluessel.
# Am 26.09.2026 hat genau das jede Sicherung auf dem Stick unlesbar gemacht: die
# Neuinstallation erzeugte einen neuen Schluessel, und niemand hatte den alten.
# Der Wiederherstellungscode IST dieser Schluessel (scripts/lib/wiederherstellungscode.sh).
# Darum fragt der Reset danach, statt ihn zu loeschen und zu schweigen:
#   - Code getippt und richtig -> weiter; die Neuinstallation nimmt ihn wieder
#     (./install.sh --wiederherstellungscode <Code>), alle Sicherungen bleiben lesbar.
#   - 'ohne' -> weiter, aber mit der ausdruecklichen Warnung.
if [ -s config/secrets/backup_encryption_key ]; then
  echo ""
  echo -e "${FETT}  Wiederherstellungscode${AUS}"
  echo "  Mit dem Schluessel dieses Geraets sind alle Sicherungen (auch die auf"
  echo "  einem Datentraeger) verschluesselt. Der Reset loescht ihn."
  echo "  Der Wiederherstellungscode ist dieser Schluessel; mit ihm laesst sich"
  echo "  jede Sicherung auch nach der Neuinstallation oeffnen."
  echo "  Anzeigen am Geraet: bash scripts/util/wiederherstellungscode.sh"
  echo ""
  read -rp "  Wiederherstellungscode eingeben (oder 'ohne' zum Verzicht): " CODE_EINGABE
  if [ "$CODE_EINGABE" = "ohne" ]; then
    echo ""
    echo -e "  ${ROT}${FETT}WARNUNG:${AUS} Ohne den Code sind ALLE bisherigen Sicherungen nach dem Reset"
    echo -e "  ${ROT}unlesbar${AUS} -- auch die auf dem Datentraeger. Das laesst sich nicht nachholen."
    read -rp "  Wirklich ohne Code fortfahren? 'ja' eingeben: " OHNE_CODE
    if [ "$OHNE_CODE" != "ja" ]; then
      echo "Abgebrochen."
      exit 1
    fi
  elif ! bash "${PROJECT_ROOT}/scripts/util/wiederherstellungscode.sh" --pruefen "$CODE_EINGABE"; then
    echo -e "  ${ROT}Der Code passt nicht zu diesem Geraet. Abgebrochen, es wurde nichts veraendert.${AUS}"
    echo "  Anzeigen: bash scripts/util/wiederherstellungscode.sh"
    exit 1
  else
    echo -e "  ${GRUEN}Der Code stimmt.${AUS} Nach dem Reset: ./install.sh --wiederherstellungscode <Code>"
    NACHRICHT_CODE=true
  fi
fi

echo ""
fi

# =============================================================================
# Der Loeschteil. Ab hier haelt kein Fehler mehr an (Regel 3).
# =============================================================================
set +e

ALS_ROOT=false
[ "$(id -u)" -eq 0 ] && ALS_ROOT=true
BESITZER="${SUDO_UID:-$(stat -c %u "$PROJECT_ROOT" 2>/dev/null)}"
GRUPPE="${SUDO_GID:-$(stat -c %g "$PROJECT_ROOT" 2>/dev/null)}"

PUNKTE=()    # "ok|rest<TAB>was<TAB>was gemessen wurde"
FEHLT=0
GESTARTET="$(date '+%d.%m.%Y %H:%M')"

json_text() {
  printf '%s' "$1" | tr -d '\000-\010\013\014\016-\037' | tr '\n\t' '  ' \
    | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'
}

# Der Stand fuer den Browser, ohne Umweg ueber `data/` (das wird geloescht):
# direkt in den Container des Backends geschrieben, in einem Zug umbenannt.
melde() { # <laeuft|fertig|unvollstaendig> <schritt>
  [ "$WEITERGABE" = true ] || { echo -e "\n${FETT}$2${AUS}"; return 0; }
  local punkt status was mass komma=''
  {
    printf '{"status":"%s","schritt":"%s","punkte":[' "$1" "$(json_text "$2")"
    for punkt in ${PUNKTE[@]+"${PUNKTE[@]}"}; do
      IFS=$'\t' read -r status was mass <<<"$punkt"
      printf '%s{"ok":%s,"was":"%s","gemessen":"%s"}' "$komma" \
        "$([ "$status" = ok ] && echo true || echo false)" "$(json_text "$was")" "$(json_text "$mass")"
      komma=','
    done
    printf ']}'
  } | docker exec -i dashboard-backend sh -c \
    'cat > /tmp/weitergabe.neu && mv /tmp/weitergabe.neu /tmp/arasul-weitergabe.json' 2>/dev/null
}

punkt() { # <ok|rest> <was> <gemessen>
  PUNKTE+=("$1"$'\t'"$2"$'\t'"$3")
  [ "$1" = ok ] || FEHLT=$((FEHLT + 1))
  if [ "$WEITERGABE" = false ]; then
    if [ "$1" = ok ]; then echo -e "  ${GRUEN}weg${AUS}   $2 ($3)"; else echo -e "  ${ROT}NOCH DA${AUS} $2 ($3)"; fi
  fi
}

anzahl() { # <pfad>: Dateien darin
  [ -e "$1" ] || { echo 0; return; }
  find "$1" -type f 2>/dev/null | wc -l | tr -d ' '
}
pfad_punkt() { # <was> <dateien vorher> <pfad...>: weg ist, was es nicht mehr gibt oder leer ist
  local was="$1" vorher="$2" pfad rest=''
  shift 2
  for pfad in "$@"; do
    [ -n "$pfad" ] || continue
    if [ -n "$(find "$pfad" ! -type d 2>/dev/null | sed -n 1p)" ]; then rest="$rest $pfad"; fi
  done
  if [ -n "$rest" ]; then punkt rest "$was" "noch da:$rest"; return; fi
  if [ "$vorher" -eq 0 ]; then punkt ok "$was" "war nichts da"; else punkt ok "$was" "Dateien gelöscht: $vorher"; fi
}

env_wert() { sed -n "s/^$1=//p" .env 2>/dev/null | tail -1 | tr -d "\"'"; }
# Wohin ein Pfad der `.env` wirklich zeigt. Relative gelten ab `compose/`, dort
# loest Compose sie auf.
ort() { # <Variable> <Vorgabe>
  local wert
  wert="$(env_wert "$1")"
  wert="${wert:-$2}"
  case "$wert" in /*) ;; *) wert="${PROJECT_ROOT}/compose/${wert}" ;; esac
  readlink -f "$wert" 2>/dev/null || printf '%s\n' "$wert"
}
# Ein Ordner ausserhalb der Installation wird geleert, nicht entfernt (er kann
# eine eigene Platte sein). Ein Tippfehler in der `.env` darf nie `/home` treffen:
# mindestens zwei Ebenen tief, und nichts, worin die Installation selbst liegt.
leere() { # <ordner>
  case "$1" in /*/*) ;; *) return 0 ;; esac
  case "${PROJECT_ROOT}/" in "$1"/*) return 0 ;; esac
  [ -d "$1" ] || return 0
  find "$1" -mindepth 1 -maxdepth 1 -exec rm -rf {} + 2>/dev/null
}

DATEN="$(ort DATA_PATH ../data)"
STAENDE="$(ort BACKUP_PATH "${DATEN}/backups")"
PROTOKOLLE="$(ort LOGS_PATH ../logs)"
GEHEIM="$(ort SECRETS_PFAD ../config/secrets)"
ZAHL_ORDNER="$(anzahl "${DATEN}/firmenordner")"
ZAHL_STAENDE="$(anzahl "$STAENDE")"
ZAHL_ZIEL="$(anzahl "${STAENDE}/ausser-haus")"
ZAHL_DATEN="$(anzahl "$DATEN")"
ZAHL_DATEN=$((ZAHL_DATEN - ZAHL_ORDNER - $(anzahl "${DATEN}/backups")))
ZAHL_PROTOKOLLE="$(anzahl "$PROTOKOLLE")"
ZAHL_ZERT="$(anzahl config/traefik/certs)"
ZAHL_KONFIG=$(($(anzahl .env) + $(anzahl "$GEHEIM") + $(anzahl config/device) + $(anzahl config/ssh)))

# -----------------------------------------------------------------------------
# 1. Was die Plattform wieder hochfahren koennte
# -----------------------------------------------------------------------------
# ZUERST, denn sonst arbeitet das Geraet gegen den Reset: der Waechter startet
# die Selbstheilung neu und darf das Geraet neu starten, und nach einem
# Stromausfall liefe `docker compose up` in einem leeren Ordner. Nur Einheiten
# DIESER Installation; `install.sh` legt sie wieder an. `stop` steht bewusst
# nicht bei `arasul-platform`: ihr ExecStop ist `docker compose down`, und das
# naehme auch den Bericht im Browser mit.
melde laeuft "Das Gerät wird angehalten"
EINHEIT=/etc/systemd/system/arasul-platform.service
if [ "$ALS_ROOT" = true ] && grep -qF "WorkingDirectory=${PROJECT_ROOT}" "$EINHEIT" 2>/dev/null; then
  systemctl disable --now docker-watchdog.timer deadman-switch.timer >/dev/null 2>&1
  systemctl stop docker-watchdog.service deadman-switch.service >/dev/null 2>&1
  systemctl disable arasul-platform.service >/dev/null 2>&1
  rm -f "$EINHEIT" /etc/systemd/system/docker-watchdog.{service,timer} \
    /etc/systemd/system/deadman-switch.{service,timer} \
    "/etc/systemd/system/arasul-sicherung@.service" /etc/udev/rules.d/99-arasul-sicherung.rules
  systemctl daemon-reload >/dev/null 2>&1
  udevadm control --reload >/dev/null 2>&1
  rm -rf /arasul/logs
fi

# -----------------------------------------------------------------------------
# 2. Jeder Container dieses Geraets, und die am Geraet gebauten App-Images
# -----------------------------------------------------------------------------
# Gemessen an drei Merkmalen, die ein Container dieses Geraets traegt und ein
# fremder nicht: das Compose-PROJEKT, der NAME `arasul-...` (App-Container
# startet das Backend einzeln, sie stehen in keiner Compose-Datei) oder ein
# ETIKETT `arasul.*`. Was nichts davon hat, bleibt stehen -- ein Werksreset
# raeumt sein eigenes Geraet auf, nicht den Rechner eines Fremden.
melde laeuft "Container und Apps werden entfernt"
eigene_container() { # [auch]: mit `auch` samt denen, die den Bericht zeigen
  local zeige=''
  if [ "$WEITERGABE" = true ] && [ "${1:-}" != auch ]; then zeige=" $ANZEIGE "; fi
  docker ps -a --format '{{.ID}}|{{.Names}}|{{.Labels}}' 2>/dev/null |
    awk -F'|' -v zeige="$zeige" -v helfer="$HELFER" -v projekt="com.docker.compose.project=${ARASUL_PROJEKT}" '
      $2 == helfer || index(zeige, " " $2 " ") { next }
      $2 ~ /^arasul-/ || $3 ~ /(^|,)arasul\./ || index("," $3 ",", "," projekt ",") { print $1 }'
}
if [ "$WEITERGABE" = true ]; then
  # Faellt einer der beiden um, darf Docker ihn nicht gegen geloeschte Pfade
  # neu starten: es legte sie leer wieder an.
  # shellcheck disable=SC2086
  docker update --restart=no $ANZEIGE >/dev/null 2>&1
fi
APP_IMAGES="$(docker images -q --filter 'label=arasul.app' 2>/dev/null)
$(docker ps -a --filter 'label=arasul.app' --format '{{.Image}}' 2>/dev/null)"
EIGENE="$(eigene_container)"
ZAHL_CONTAINER="$(wc -w <<<"$EIGENE" | tr -d ' ')"
if [ -n "$EIGENE" ]; then
  # Die Selbstheilung zuerst: sie startet neu, was verschwindet.
  docker rm -f self-healing-agent >/dev/null 2>&1
  # shellcheck disable=SC2086
  docker rm -f $EIGENE >/dev/null 2>&1
fi
APP_IMAGES="$(sort -u <<<"$APP_IMAGES" | grep -v '^$')"
ZAHL_IMAGES="$(wc -w <<<"$(docker images -q --filter 'label=arasul.app' 2>/dev/null | sort -u)" | tr -d ' ')"
if [ -n "$APP_IMAGES" ]; then
  # shellcheck disable=SC2086
  docker rmi -f $APP_IMAGES >/dev/null 2>&1
fi
# Zwischenstufen eines App-Baus tragen kein Etikett, aber den Code der App.
docker image prune -f >/dev/null 2>&1
docker builder prune -f >/dev/null 2>&1

# -----------------------------------------------------------------------------
# 3. Volumes: die Datenbank, ihre Aenderungsprotokolle (WAL), das Zertifikat der
#    eigenen Domain. Die Modelle bleiben liegen, statt wie frueher kopiert und
#    zurueckgelegt zu werden.
# -----------------------------------------------------------------------------
melde laeuft "Datenbank und Änderungsprotokolle werden gelöscht"
zu_loeschende_volumes() {
  if [ "$MIT_MODELLEN" = true ]; then arasul_volumes; else arasul_volumes | grep -vE "$ARASUL_MODELL_VOLUMES"; fi
}
ZAHL_VOLUMES="$(zu_loeschende_volumes | grep -c .)"
raeume_volumes() {
  local volume ort
  while read -r volume; do
    [ -n "$volume" ] || continue
    docker volume rm -f "$volume" >/dev/null 2>&1 && continue
    # Traefik haelt das Volume seines Zertifikats noch: sein Inhalt geht jetzt,
    # das leere Volume mit ihm zum Schluss.
    ort="$(docker volume inspect -f '{{.Mountpoint}}' "$volume" 2>/dev/null)"
    case "$ort" in */volumes/*/_data) [ "$ALS_ROOT" = true ] && leere "$ort" ;; esac
  done <<<"$(zu_loeschende_volumes)"
}
raeume_volumes

# -----------------------------------------------------------------------------
# 4. Terminal-Nutzer: jeder hat einen eigenen Ordner unter /home
# -----------------------------------------------------------------------------
ZAHL_TERMINAL=0
if [ "$ALS_ROOT" = true ] && getent group arasul-terminal >/dev/null 2>&1; then
  melde laeuft "Terminal-Nutzer werden entfernt"
  while read -r nutzer _; do
    [ -n "$nutzer" ] || continue
    bash "${SCRIPT_DIR}/../terminal/nutzer.sh" entfernen "$nutzer" >/dev/null 2>&1 </dev/null
    ZAHL_TERMINAL=$((ZAHL_TERMINAL + 1))
  done <<<"$(bash "${SCRIPT_DIR}/../terminal/nutzer.sh" liste 2>/dev/null)"
  bash "${SCRIPT_DIR}/../terminal/einrichten.sh" --abbauen >/dev/null 2>&1
  rm -rf /etc/arasul-terminal
fi

# -----------------------------------------------------------------------------
# 5. Die Dateien
# -----------------------------------------------------------------------------
melde laeuft "Firmenordner, Sicherungen und Zugänge werden gelöscht"
# Erst, was die `.env` woanders hingelegt hat (eigene Platte, Verknuepfung).
for ordner in "$DATEN" "$STAENDE" "$PROTOKOLLE" "$GEHEIM"; do
  leere "$ordner"
done
[ "$WEITERGABE" = true ] || echo "  Loesche Kundendaten und Konfiguration..."
rm -f .env
# Die Zertifikate liegen in `config/traefik/certs/`, und bis zum 27.08.2026
# fehlten sie hier: ein zurueckgesetztes Geraet behielt den privaten Schluessel
# der CA des vorigen Kunden.
rm -rf config/device/ config/traefik/certs/ config/ssh/ config/secrets/
rm -f config/.traefik-credentials
rm -rf data/ logs/ cache/ updates/

# -----------------------------------------------------------------------------
# 6. Was eine fruehere Fassung liegen liess
# -----------------------------------------------------------------------------
# Kopien der `.env` und alte Ablageorte, hier und in abgegebenen Ordnern
# frueherer Fassungen nebenan (`ABGEGEBEN.txt`): dort steht nur noch Programm,
# und falls doch Zustand, dann der dieses Kunden.
alte_reste() { # <ordner>
  rm -rf "$1"/.env.bak* "$1"/.env.backup* "$1/config/license.key" "$1/config/certs" "$1/config/profiles"
}
alte_reste "$PROJECT_ROOT"
for nachbar in "$(dirname "$PROJECT_ROOT")"/*/; do
  nachbar="${nachbar%/}"
  [ "$nachbar" != "$PROJECT_ROOT" ] && [ -f "${nachbar}/${ARASUL_ABGEGEBEN}" ] || continue
  alte_reste "$nachbar"
  for pfad in "${ARASUL_ZUSTAND[@]}"; do rm -rf "${nachbar:?}/${pfad}"; done
done
# Der Zeiger auf diese Installation (`installation_merken`).
HEIM="$(getent passwd "$BESITZER" 2>/dev/null | cut -d: -f6)"
ZEIGER="${HEIM:+${HEIM}/.arasul/installation}"
if [ -n "$ZEIGER" ] && [ "$(sed -n 1p "$ZEIGER" 2>/dev/null)" = "$PROJECT_ROOT" ]; then
  rm -f "$ZEIGER"
  rmdir "$(dirname "$ZEIGER")" 2>/dev/null
fi

# -----------------------------------------------------------------------------
# 7. Nachmessen
# -----------------------------------------------------------------------------
melde laeuft "Das Gerät misst nach"
messen() {
  PUNKTE=()
  FEHLT=0
  local rest
  rest="$(eigene_container | grep -c .)"
  if [ "$rest" -eq 0 ]; then punkt ok "Dienste und Apps" "Container entfernt: $ZAHL_CONTAINER"
  else punkt rest "Dienste und Apps" "Container noch da: $rest"; fi
  rest="$(docker images -q --filter 'label=arasul.app' 2>/dev/null | grep -c .)"
  if [ "$rest" -eq 0 ]; then punkt ok "Gebaute App-Programme" "Images entfernt: $ZAHL_IMAGES"
  else punkt rest "Gebaute App-Programme" "Images noch da: $rest"; fi

  # Ein Volume zaehlt als weg, wenn es weg ist oder (Traefik) leer.
  local volume ort offen=''
  while read -r volume; do
    [ -n "$volume" ] || continue
    ort="$(docker volume inspect -f '{{.Mountpoint}}' "$volume" 2>/dev/null)"
    if [ "$WEITERGABE" = false ] || [ -n "$(find "$ort" -type f 2>/dev/null | sed -n 1p)" ]; then offen="$offen $volume"; fi
  done <<<"$(zu_loeschende_volumes)"
  if [ -z "$offen" ]; then punkt ok "Datenbank samt Änderungsprotokollen (WAL)" "Volumes geleert: $ZAHL_VOLUMES"
  else punkt rest "Datenbank samt Änderungsprotokollen (WAL)" "noch da:$offen"; fi

  pfad_punkt "Firmenordner" "$ZAHL_ORDNER" "${DATEN}/firmenordner"
  pfad_punkt "Sicherungen auf diesem Gerät" "$ZAHL_STAENDE" "$STAENDE" "${DATEN}/backups"
  pfad_punkt "Zugang zum Ziel außer Haus" "$ZAHL_ZIEL" "${STAENDE}/ausser-haus"
  pfad_punkt "Zertifikate und ihre Schlüssel" "$ZAHL_ZERT" config/traefik/certs
  pfad_punkt "Einstellungen, Geheimnisse und Sicherungsschlüssel" "$ZAHL_KONFIG" \
    .env "$GEHEIM" config/secrets config/device config/ssh config/.traefik-credentials
  pfad_punkt "Apps, Flows, Lizenz und übrige Dateien" "$ZAHL_DATEN" "$DATEN" data cache updates
  pfad_punkt "Protokolle der Dienste" "$ZAHL_PROTOKOLLE" "$PROTOKOLLE" logs
  if [ "$ZAHL_TERMINAL" -gt 0 ]; then
    rest="$(getent passwd | grep -cE '^ara-[0-9]+:')"
    if [ "$rest" -eq 0 ]; then punkt ok "Terminal-Nutzer mit ihren Ordnern" "Nutzer entfernt: $ZAHL_TERMINAL"
    else punkt rest "Terminal-Nutzer mit ihren Ordnern" "Nutzer noch da: $rest"; fi
  fi
}
messen

# -----------------------------------------------------------------------------
# 8. Der Bericht im Browser, dann gehen auch die letzten beiden Dienste
# -----------------------------------------------------------------------------
if [ "$WEITERGABE" = true ]; then
  if [ "$FEHLT" -eq 0 ]; then melde fertig "Das Gerät ist leer"
  else melde unvollstaendig "Nicht alles ließ sich löschen"; fi
  # Bis der Browser ihn geholt hat (das Backend legt dann die Marke ab),
  # hoechstens zehn Minuten.
  for _ in $(seq 1 120); do
    docker exec dashboard-backend test -e /tmp/arasul-weitergabe-gelesen 2>/dev/null && break
    [ "$(docker inspect -f '{{.State.Running}}' dashboard-backend 2>/dev/null)" = true ] || break
    sleep 5
  done
  EIGENE="$(eigene_container auch)"
  ZAHL_CONTAINER=$((ZAHL_CONTAINER + $(wc -w <<<"$EIGENE")))
  # shellcheck disable=SC2086
  [ -z "$EIGENE" ] || docker rm -f $EIGENE >/dev/null 2>&1
  WEITERGABE=false
  raeume_volumes
  # Was die zwei waehrenddessen noch geschrieben haben.
  rm -rf data logs
  messen >/dev/null
fi
NETZE="$(docker network ls -q --filter "label=com.docker.compose.project=${ARASUL_PROJEKT}" 2>/dev/null)"
# shellcheck disable=SC2086
[ -z "$NETZE" ] || docker network rm $NETZE >/dev/null 2>&1

# Der Fernzugriff gehoert dem, der das Geraet abgibt. Nur auf dem Weg der
# Weitergabe, nur wenn alles weg ist, und ganz zuletzt: wer von Hand arbeitet,
# sitzt womoeglich gerade ueber ihn am Geraet, und ein Rest braucht ihn noch.
FERN=''
command -v tailscale >/dev/null 2>&1 && FERN='Die Anmeldung an Tailscale. Abmelden: sudo tailscale logout'
if [[ " $* " == *' --weitergabe '* ]] && [ "$FEHLT" -eq 0 ] && command -v tailscale >/dev/null 2>&1; then
  if timeout 60 tailscale logout >/dev/null 2>&1; then FERN=''
  else FERN='Die Anmeldung an Tailscale, sie ließ sich nicht beenden. Von Hand: sudo tailscale logout'; fi
fi

# Der SSD sagen, welche Bloecke frei sind: die meisten geben sie danach nicht
# mehr heraus. Kein Ersatz fuer Verschluesselung, deshalb aendert es $EHRLICH nicht.
if [ "$ALS_ROOT" = true ]; then
  for stelle in "$PROJECT_ROOT" "$(docker info -f '{{.DockerRootDir}}' 2>/dev/null)"; do
    [ -d "$stelle" ] && timeout 600 fstrim "$(df -P "$stelle" | awk 'NR == 2 { print $6 }')" >/dev/null 2>&1
  done
fi

# -----------------------------------------------------------------------------
# 9. Der Bericht am Geraet, und das Verzeichnis gehoert wieder dem Menschen
# -----------------------------------------------------------------------------
{
  echo "Arasul: alles gelöscht vor der Weitergabe"
  echo "Begonnen ${GESTARTET}, fertig $(date '+%d.%m.%Y %H:%M')"
  echo
  if [ "$FEHLT" -eq 0 ]; then echo "ERGEBNIS: Auf dem Gerät ist nichts davon übrig. Nachgemessen:"
  else echo "ERGEBNIS: ${FEHLT} Punkt(e) NICHT vollständig gelöscht. Nachgemessen:"; fi
  echo
  for punkt in "${PUNKTE[@]}"; do
    IFS=$'\t' read -r status was mass <<<"$punkt"
    printf '  %-8s %s (%s)\n' "$([ "$status" = ok ] && echo weg || echo 'NOCH DA')" "$was" "$mass"
  done
  echo
  echo "Bleibt, und zwar mit Absicht:"
  echo "  - Kopien auf Datenträgern und am Ziel außer Haus"
  echo "  - Abgeglichene Kopien des Firmenordners auf verbundenen Rechnern"
  [ "$MIT_MODELLEN" = true ] || echo "  - Die KI-Modelle, sie enthalten keine Daten des Kunden"
  echo "  - Das Programm Arasul und das Betriebssystem mit Benutzerkonten, SSH-Zugängen und Systemprotokoll"
  [ -z "$FERN" ] || echo "  - ${FERN}"
  echo
  echo "$EHRLICH" | fold -s -w 78
} > "$BERICHT"

if [ "$ALS_ROOT" = true ] && [ -n "$BESITZER" ]; then
  chown -R "${BESITZER}:${GRUPPE}" "$PROJECT_ROOT" 2>/dev/null
fi

echo ""
cat "$BERICHT"
echo ""
echo "  Dieser Bericht liegt in ${BERICHT}"
echo "  Weiter geht es nur mit der Installation: ./install.sh"
if [ "${NACHRICHT_CODE:-false}" = true ]; then
  echo ""
  echo "  Damit die bisherigen Sicherungen lesbar bleiben:"
  echo "      ./install.sh --wiederherstellungscode <Ihr Wiederherstellungscode>"
fi
echo ""
[ "$FEHLT" -eq 0 ]
