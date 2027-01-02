#!/bin/bash
# =============================================================================
# Die Erstausgabe: was ein Geraet genau einmal sagt (Phase C10, 28.08.2026)
# =============================================================================
# Nach einer Installation gibt es zwei Zeichenketten, die auf diesem Geraet
# NIRGENDS nachzuschlagen sind, weil von beiden nur ein Abdruck gespeichert
# wird:
#
#   * das Startpasswort des Administrators (bcrypt in `admin_users`),
#   * der Deploy-Schluessel fuer das Ara-Kit, Bereich `app:deploy`
#     (bcrypt in `api_keys`, Phase C5).
#
# Bis zum 28.08.2026 standen sie nur auf dem Bildschirm, und zwar erst hinter
# einer Bedingung: der Bootstrap zeigte seine Zusammenfassung nur, wenn der
# Rauchtest gruen war. Am Orin war er rot -- weil er nicht wartete, nicht weil
# etwas fehlte -- und damit wurde ein Kit-Schluessel angelegt, den nie jemand
# gesehen hat. Ein Geheimnis, das der Mensch nicht bekommt, ist kein Geheimnis,
# sondern ein verlorener Schluessel.
#
# Deshalb liegt die Ausgabe hier, in einem Skript mit einer Aufgabe:
#
#   1. Sie erscheint IMMER, unabhaengig vom Ergebnis des Rauchtests, und vor
#      dem Fehlerbericht -- was auf dem Bildschirm zuletzt steht, liest der
#      Mensch zuerst, und das soll nicht der Fehlerbericht sein.
#   2. Sie steht zusaetzlich in `config/secrets/erstausgabe.txt` (0600), damit
#      ein zugescrolltes Terminal keinen Schluessel kostet. Die Datei sagt in
#      ihrer ersten Zeile, dass sie nach dem Lesen zu loeschen ist.
#
# Aufruf (der Bootstrap tut das; von Hand geht es auch):
#
#   bash scripts/util/erstausgabe.sh --passwort 'Ara...9' --schluessel aras_...
#   bash scripts/util/erstausgabe.sh --datei /tmp/probe.txt --nur-datei
#   bash scripts/util/erstausgabe.sh --aktualisierung
#
# Ohne Geheimnis wird KEINE Datei geschrieben und eine vorhandene nicht
# angefasst: ein zweiter Bootstrap-Lauf auf demselben Geraet kennt das
# Startpasswort nicht mehr (es ist aus der `.env` entwertet) und darf die
# Erstausgabe des ersten Laufs nicht ueberschreiben.
#
# Rueckgabe: immer 0. Diese Ausgabe darf keine Installation abbrechen.
# =============================================================================
set -uo pipefail

WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$WURZEL"

GRUEN='\033[0;32m'; BLAU='\033[0;34m'; GELB='\033[1;33m'; FETT='\033[1m'; AUS='\033[0m'

PASSWORT=""
SCHLUESSEL=""
# Der Wiederherstellungscode (J37): der Sicherungsschluessel in Gruppen zu vier.
WIEDERHERSTELLUNGSCODE=""
DATEI="config/secrets/erstausgabe.txt"
NUR_DATEI=false
# Eine Aktualisierung hat keine Geheimnisse zu nennen -- sie hat schon welche.
# "ARASUL 0.5.0 ist installiert" waere dort eine falsche Auskunft: es ist
# dasselbe Geraet mit derselben CA, demselben Administrator und demselben
# Kit-Schluessel, nur mit neuer Fassung.
AKTUALISIERUNG=false
# Die Logdatei, in die das Standardmodell gerade geholt wird (J35), sonst leer.
MODELL_LOG=""

while [ $# -gt 0 ]; do
  case "$1" in
    --passwort)   PASSWORT="${2:-}"; shift 2 ;;
    --schluessel) SCHLUESSEL="${2:-}"; shift 2 ;;
    --wiederherstellungscode) WIEDERHERSTELLUNGSCODE="${2:-}"; shift 2 ;;
    --datei)      DATEI="${2:-}"; shift 2 ;;
    --nur-datei)  NUR_DATEI=true; shift ;;
    --aktualisierung) AKTUALISIERUNG=true; shift ;;
    --modell-log) MODELL_LOG="${2:-}"; shift 2 ;;
    --hilfe|-h)   sed -n '2,40p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unbekannte Option: $1" >&2; exit 2 ;;
  esac
done

# Wie `env_wert` in `arasul`: letztes Vorkommen, Anfuehrungszeichen weg,
# Vorgabe bei leer. Der bcrypt-Hash steht seit dem 28.08.2026 in
# Anfuehrungszeichen, weil docker compose sein `$` sonst als Variable liest.
env_wert() {
  local schluessel="$1" vorgabe="${2:-}" wert=""
  if [ -f .env ]; then
    wert=$(grep "^${schluessel}=" .env 2>/dev/null | tail -1 | cut -d'=' -f2- || true)
  fi
  case "$wert" in
    "'"*"'") wert="${wert#\'}"; wert="${wert%\'}" ;;
    '"'*'"') wert="${wert#\"}"; wert="${wert%\"}" ;;
  esac
  printf '%s' "${wert:-$vorgabe}"
}

# Der Zugang (J69, scripts/lib/zugang.sh). Auf einem Server im Internet ist der
# Netzname im Firmennetz die falsche Auskunft: dort zaehlt die private Adresse.
ZUGANG="$(env_wert ARASUL_ZUGANG)"
BINDUNG="$(env_wert ARASUL_BIND_ADRESSE)"
NOCH_ZU=false
ADRESSE_PRIVAT=""
if [ "$ZUGANG" = privat ]; then
  if [ "${BINDUNG:-127.0.0.1}" = 127.0.0.1 ]; then NOCH_ZU=true; else ADRESSE_PRIVAT="https://${BINDUNG}/"; fi
fi

BENUTZER="$(env_wert ADMIN_USERNAME admin)"
NETZNAME="$(env_wert MDNS_NAME arasul)"
FASSUNG="$(env_wert SYSTEM_VERSION)"

# Der SSH-Port, wenn die Haertung ihn geaendert hat (J35, 25.09.2026).
# `scripts/security/haerten.sh` schreibt ihn nach `config/ssh-port`. Steht dort
# etwas anderes als 22, gehoert es hierher: das Ara-Kit liest diese Ausgabe mit,
# und ein Kit, das weiter auf 22 klopft, steht vor einer Wand.
SSH_PORT_NEU=""
if [ -f config/ssh-port ]; then
  SSH_PORT_NEU="$(tr -dc '0-9' < config/ssh-port)"
  [ "$SSH_PORT_NEU" = "22" ] && SSH_PORT_NEU=""
fi
# Und was mit SSH in DIESEM Lauf geschah, als ein Satz (J35, 27.09.2026). Ohne
# Satz stand hier bei jeder Aktualisierung eines einmal gehaerteten Geraets
# "SSH-Port geaendert", obwohl nichts geaendert wurde.
SSH_SATZ=""
[ -f config/ssh-satz ] && SSH_SATZ="$(head -1 config/ssh-satz)"

# Der MagicDNS-Name, falls das Geraet in einem Tailnet ist. Dort antwortet
# Traefik selbst -- `tailscale serve` ist seit dem 28.08.2026 gestrichen, weil
# es tailscaled 443 binden liess (docs/ops/NETZNAME_UND_ZERTIFIKAT.md).
TAILNETZ="$(tailscale status --json 2>/dev/null | grep -o '"DNSName":"[^"]*"' | head -1 | cut -d'"' -f4 | sed 's/\.$//' || true)"

# -----------------------------------------------------------------------------
# Auf den Bildschirm
# -----------------------------------------------------------------------------
if [ "$NUR_DATEI" = false ]; then
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  if [ "$AKTUALISIERUNG" = true ]; then
    echo -e "${GRUEN}  ARASUL laeuft jetzt als ${FASSUNG:-Vorserie}${AUS}"
  else
    echo -e "${GRUEN}  ARASUL ${FASSUNG:-Vorserie} ist installiert${AUS}"
  fi
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo ""
  # Der nackte Name zuerst: den lernt der Router ueber den DHCP-Hostnamen, und
  # so tippt ein Mitarbeiter ihn. `.local` ist der Rueckfall ueber mDNS.
  if [ "$NOCH_ZU" = true ]; then
    echo -e "  ${GELB}Warnung: Arasul ist noch von keinem anderen Rechner aus erreichbar.${AUS}"
    echo "                Dieser Server steht im Internet, deshalb hoert Arasul nur auf"
    echo "                ein privates Netz, und das fehlt noch. Einrichten (Tailscale):"
    echo "                  curl -fsSL https://tailscale.com/install.sh | sh"
    echo "                  sudo tailscale up"
    echo "                Danach oeffnet sich Arasul dort innerhalb einer Minute von"
    echo "                selbst. Die Adresse zeigt: ./arasul zugang"
  elif [ -n "$ADRESSE_PRIVAT" ]; then
    echo -e "  Oberflaeche   ${BLAU}${ADRESSE_PRIVAT}${AUS} (nur im privaten Netz)"
  else
  echo -e "  Oberflaeche   ${BLAU}https://${NETZNAME}/${AUS}"
  echo -e "                ${BLAU}https://${NETZNAME}.local/${AUS} (Rueckfall)"
  fi
  if [ "${ARASUL_ZUGANG_WUNSCH:-}" = oeffentlich ]; then
    echo ""
    echo "  Oeffentlich   Sie wollten Arasul oeffentlich erreichbar machen. Das geht erst"
    echo "                ohne Startpasswort. Hier auf dem Server ein eigenes setzen:"
    echo "                  ./arasul reset-password ${BENUTZER}"
    echo "                  ./arasul zugang oeffentlich"
  fi
  # Fuer eine Maschine (das Ara-Kit), wie ARASUL_SSH_PORT.
  if [ "$ZUGANG" = privat ]; then echo "  ARASUL_ZUGANG=privat ARASUL_ADRESSE=${BINDUNG:-127.0.0.1}"; fi
  [ -n "$TAILNETZ" ] && echo -e "  Von unterwegs ${BLAU}https://${TAILNETZ}${AUS} (Tailscale)"
  echo ""
  echo "  Administrator ${BENUTZER}"
  if [ -n "$PASSWORT" ]; then
    echo -e "  ${FETT}Startpasswort ${PASSWORT}${AUS}"
    echo "                Beim ersten Anmelden wird es gewechselt."
  elif [ "$AKTUALISIERUNG" = true ]; then
    echo "  Passwort      unveraendert (auch CA, Kit-Schluessel und Daten)"
  else
    echo "  Passwort      wie beim Einrichten vergeben"
  fi
  if [ -n "$SCHLUESSEL" ]; then
    echo ""
    echo "  Schluessel fuer das Ara-Kit (Bereich app:deploy)"
    echo -e "  ${FETT}${SCHLUESSEL}${AUS}"
    echo "                Ins Kit eintragen. Er gilt, bis ihn jemand widerruft:"
    echo "                Verwaltung > Geraet > Schluessel fuer das Ara-Kit"
  fi
  if [ -n "$WIEDERHERSTELLUNGSCODE" ]; then
    echo ""
    echo "  Wiederherstellungscode (fuer die Sicherungen)"
    echo -e "  ${FETT}${WIEDERHERSTELLUNGSCODE}${AUS}"
    echo "                AUFSCHREIBEN und AUSSERHALB des Geraets aufbewahren."
    echo "                Ohne ihn laesst sich keine Sicherung mehr oeffnen, wenn"
    echo "                das Geraet neu aufgesetzt wird oder verloren geht."
  fi
  if [ -n "$SSH_SATZ" ]; then
    echo ""
    echo "  SSH           ${SSH_SATZ}"
  fi
  if [ -n "$SSH_PORT_NEU" ] && grep -q 'gehaertet' <<<"$SSH_SATZ"; then
    echo -e "  ${GELB}Warnung: SSH-Port geaendert, SSH laeuft auf Port ${SSH_PORT_NEU}${AUS}"
    echo "                Im Ara-Kit: --port ${SSH_PORT_NEU}; von Hand: ssh -p ${SSH_PORT_NEU} ..."
  elif [ -n "$SSH_PORT_NEU" ] && [ -z "$SSH_SATZ" ]; then
    echo ""
    echo -e "  ${GELB}Warnung: SSH-Port geaendert, SSH laeuft auf Port ${SSH_PORT_NEU}${AUS}"
    echo "                Im Ara-Kit: --port ${SSH_PORT_NEU}; von Hand: ssh -p ${SSH_PORT_NEU} ..."
  fi
  if [ -n "$MODELL_LOG" ]; then
    echo ""
    echo "  Standardmodell $(env_wert LLM_MODEL)"
    echo "                wird im Hintergrund geholt (am Orin rund eine Stunde)."
    echo "                Fortschritt: tail -f ${MODELL_LOG}"
  fi
  echo ""
  if [ "$AKTUALISIERUNG" = false ]; then
    echo "  Der Browser warnt beim ersten Aufruf vor dem Zertifikat. Das hoert"
    echo "  auf, sobald das CA-Zertifikat dieses Geraets verteilt ist:"
    echo "  Einstellungen > Sicherheit > Geraetezertifikat."
    echo "  Anleitung: docs/ops/NETZNAME_UND_ZERTIFIKAT.md"
    echo ""
  fi
  echo "  Befehle: ./arasul status | logs | stop | restart"
  echo ""
fi

# -----------------------------------------------------------------------------
# In die Datei
# -----------------------------------------------------------------------------
if [ -z "$PASSWORT" ] && [ -z "$SCHLUESSEL" ] && [ -z "$WIEDERHERSTELLUNGSCODE" ]; then
  [ "$NUR_DATEI" = false ] && echo -e "  ${GELB}Kein Geheimnis zu hinterlegen -- ${DATEI} bleibt, wie sie ist.${AUS}"
  exit 0
fi

mkdir -p "$(dirname "$DATEI")" 2>/dev/null || true
chmod 700 "$(dirname "$DATEI")" 2>/dev/null || true

# Erst die Rechte, dann der Inhalt: zwischen `>` und `chmod` laege sonst ein
# Moment, in dem das Startpasswort mit den Vorgaberechten der Umask auf der
# Platte steht.
: >"$DATEI" 2>/dev/null || { echo "Konnte ${DATEI} nicht anlegen." >&2; exit 0; }
chmod 600 "$DATEI" 2>/dev/null || true

{
  echo "Arasul ${FASSUNG:-Vorserie} -- Erstausgabe vom $(date '+%d.%m.%Y %H:%M')"
  echo ""
  echo "DIESE DATEI NACH DEM LESEN LOESCHEN."
  echo "Sie enthaelt die beiden Geheimnisse der Installation im Klartext; auf"
  echo "dem Geraet selbst sind sie sonst nirgends nachzuschlagen."
  echo ""
  echo "    shred -u ${DATEI}   (oder: rm ${DATEI})"
  echo ""
  if [ "$ZUGANG" = privat ]; then
    echo "Oberflaeche     nur im privaten Netz, Adresse: ./arasul zugang"
  else
    echo "Oberflaeche     https://${NETZNAME}/   (Rueckfall https://${NETZNAME}.local/)"
  fi
  [ -n "$TAILNETZ" ] && echo "Von unterwegs   https://${TAILNETZ}"
  echo ""
  [ -n "$SSH_PORT_NEU" ] && echo "SSH             Port ${SSH_PORT_NEU} (nach der Haertung; im Ara-Kit --port ${SSH_PORT_NEU})"
  echo ""
  echo "Administrator   ${BENUTZER}"
  if [ -n "$PASSWORT" ]; then
    echo "Startpasswort   ${PASSWORT}"
    echo "                Beim ersten Anmelden wird es gewechselt."
  else
    echo "Passwort        beim Einrichten vergeben, hier nicht hinterlegt"
  fi
  echo ""
  if [ -n "$SCHLUESSEL" ]; then
    echo "Kit-Schluessel  ${SCHLUESSEL}"
    echo "                Bereich app:deploy. Damit rollt das Ara-Kit Apps auf"
    echo "                dieses Geraet (docs/features/APP-PAKET.md)."
    echo "                Er gilt, bis ihn jemand widerruft. Ansehen, ersetzen und"
    echo "                widerrufen: Verwaltung > Geraet > Schluessel fuer das Ara-Kit"
  else
    echo "Kit-Schluessel  keiner angelegt. Nachholen:"
    echo "                bash scripts/util/kit-schluessel.sh anlegen \"Kit von ...\""
  fi
  if [ -n "$WIEDERHERSTELLUNGSCODE" ]; then
    echo ""
    echo "Wiederherstellungscode  ${WIEDERHERSTELLUNGSCODE}"
    echo "                Das ist der Schluessel der Sicherungen. Aufschreiben und"
    echo "                AUSSERHALB des Geraets aufbewahren; ohne ihn sind die"
    echo "                Sicherungen nach einem Werksreset oder bei Geraeteverlust"
    echo "                nicht mehr zu oeffnen. Neu aufsetzen mit demselben Code:"
    echo "                ./install.sh --wiederherstellungscode <Code>"
  fi
} >>"$DATEI"

if [ "$NUR_DATEI" = false ]; then
  echo -e "  Beides steht auch in ${FETT}${DATEI}${AUS} (nur fuer den Besitzer lesbar)."
  echo "  Nach dem Notieren loeschen: shred -u ${DATEI}"
  echo ""
fi

exit 0
