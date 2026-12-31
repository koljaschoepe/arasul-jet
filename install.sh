#!/bin/bash
# =============================================================================
# Der Einstiegspunkt des Auslieferungsartefakts (Phase C10, 27.08.2026)
# =============================================================================
# Ein Mensch mit einem frischen Jetson tippt eine Zeile:
#
#   curl -fsSL https://www.arasul.de/api/install | sh -s -- --token=IHR_INSTALLATIONSCODE
#
# Die Website laedt das Artefakt hinter ihrem Token, packt es aus und ruft
# GENAU DIESE DATEI auf. Ihr Name steht im Artefakt selbst
# (`arasul-release.json`, Feld `einstiegspunkt`), damit weder das Ara-Kit noch
# die Website ihn raten muss. Wer das Artefakt von Hand herunterlaedt, macht
# dasselbe zu Fuss:
#
#   tar xzf arasul-<Fassung>.tar.gz
#   cd arasul-<Fassung>
#   ./install.sh
#
# WAS DIESE DATEI IST: eine duenne Schicht ueber `./arasul bootstrap`. Sie legt
# an, was der Bootstrap voraussetzt und was ein unbeaufsichtigter Lauf nicht
# erfragen kann -- die `.env`, den Netznamen, die Fassung aus dem Bau -- und
# uebergibt dann. Was danach passiert (Hardware pruefen, Zertifikate, Images
# bauen, Datenbank, Admin, Kit-Schluessel), steht im Bootstrap und nur dort.
# Zwei Installationswege waeren zwei Orte, an denen ein Geraet anders aussieht.
#
# Aufruf:
#   ./install.sh                              Startpasswort wird erzeugt und gezeigt
#   ./install.sh --passwort 'Geheim123'       Passwort vorgeben
#   ./install.sh --name werkstatt             anderer Netzname als `arasul`
#   ./install.sh --ohne-lokale-ki             ohne Sprachmodelle am Geraet: laeuft auf
#                                             jedem Linux-Server ohne Grafikkarte
#   ./install.sh --mit-lokaler-ki             mit Sprachmodellen (NVIDIA-Grafikkarte);
#                                             ohne beide Schalter fragt der Installer
#   ./install.sh --nur-vorbereiten            .env schreiben, Bootstrap NICHT starten
#   ./install.sh --uebernehmen /pfad/alt      vorhandene Installation von Hand nennen
#   ./install.sh --ssh-behalten               SSH, ufw und fail2ban nicht haerten
#                                             (auch --keep-ssh, wie im Ara-Kit)
#   ./install.sh --haerten                    auch bei einer Aktualisierung haerten
#   ./install.sh --wiederherstellungscode ABCD-EFGH-...
#                                             den Code einer frueheren Installation
#                                             nennen, damit deren Sicherungen
#                                             lesbar bleiben (nach einem Werksreset)
#   ./install.sh --hilfe
#
# UND ES AKTUALISIERT. Findet dieses Artefakt eine vorhandene Installation in
# einem ANDEREN Verzeichnis, uebernimmt es sie: der Zustand des Geraets zieht
# hierher um -- Geheimnisse, Geraete-CA, Datenbankzugang, Apps, Flows,
# Sicherungen -- und danach ist DIESES Verzeichnis das Geraet. Ohne diesen
# Schritt erzeugte `interactive_setup.sh` bedingungslos neue Geheimnisse,
# waehrend der feste Projektname dieselben Volumes uebernahm: alte Datenbank,
# neues Passwort. Wo das Geraet steht, sagt Docker, nicht eine Annahme --
# siehe `scripts/lib/installation.sh`.
#
# `--nur-vorbereiten` ist fuer die Pruefung da, nicht fuer den Kunden: es
# durchlaeuft alles, was ohne die Hardware eines Jetson geht -- Fassung,
# Voraussetzungen, `.env` -- und haelt vor dem Bootstrap an. Die CI faehrt
# damit bei jedem Zug eine Installation auf einem leeren Rechner durch
# (`.github/workflows/test.yml`, Job "Installation"). Ohne diesen Lauf war der
# einzige Test der Auslieferung ein Werksreset am Orin von Hand, und genau
# deshalb fiel am 28.08.2026 erst dort auf, dass der Bootstrap gar nicht
# durchlaeuft.
# =============================================================================
set -euo pipefail

WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$WURZEL"

# shellcheck source=scripts/lib/fassung.sh
source "${WURZEL}/scripts/lib/fassung.sh"
# shellcheck source=scripts/lib/installation.sh
source "${WURZEL}/scripts/lib/installation.sh"
# shellcheck source=scripts/lib/lokale-ki.sh
source "${WURZEL}/scripts/lib/lokale-ki.sh"

ROT='\033[0;31m'; GRUEN='\033[0;32m'; GELB='\033[1;33m'; BLAU='\033[0;34m'; FETT='\033[1m'; AUS='\033[0m'
sagen()   { echo -e "${BLAU}[INSTALL]${AUS} $*"; }
gut()     { echo -e "${GRUEN}[INSTALL]${AUS} $*"; }
achtung() { echo -e "${GELB}[INSTALL]${AUS} $*"; }
fehler()  { echo -e "${ROT}[INSTALL]${AUS} $*" >&2; }

PASSWORT="${ADMIN_PASSWORD:-}"
NETZNAME="${ARASUL_NETZNAME:-arasul}"
NUR_VORBEREITEN=false
UEBERNEHMEN="${ARASUL_UEBERNEHMEN:-}"
AKTUALISIERUNG=false
LOKALE_KI="${ARASUL_LOKALE_KI:-}"

while [ $# -gt 0 ]; do
  case "$1" in
    --passwort) PASSWORT="$2"; shift 2 ;;
    --name)     NETZNAME="$2"; shift 2 ;;
    --nur-vorbereiten) NUR_VORBEREITEN=true; shift ;;
    --uebernehmen) UEBERNEHMEN="$2"; shift 2 ;;
    --ssh-behalten|--keep-ssh)
      export ENABLE_SSH_HARDENING=false ENABLE_FIREWALL=false; shift ;;
    --ohne-lokale-ki) LOKALE_KI=nein; shift ;;
    --mit-lokaler-ki) LOKALE_KI=ja; shift ;;
    --haerten) export ARASUL_HAERTEN=ja; shift ;;
    --wiederherstellungscode) export ARASUL_WIEDERHERSTELLUNGSCODE="$2"; shift 2 ;;
    --hilfe|-h)
      sed -n '2,60p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *) fehler "Unbekannte Option: $1"; exit 2 ;;
  esac
done

echo ""
echo -e "${FETT}  Arasul wird installiert${AUS}"
echo ""

# -----------------------------------------------------------------------------
# 1. Fassung aus dem Bau
# -----------------------------------------------------------------------------
# Zuerst, nicht zuletzt: wenn das Artefakt seine eigene Fassung nicht kennt,
# faengt die Installation gar nicht erst an. Ein Geraet ohne Fassung nimmt
# spaeter keine Aktualisierung an (`validateManifest`), und das faellt erst
# Monate spaeter auf.
FASSUNG="$(fassung_aus_bau "$WURZEL")"
HASH="$(bau_hash "$WURZEL")"
if [ -z "$FASSUNG" ]; then
  fehler "Dieses Verzeichnis nennt keine Fassung."
  fehler "  Erwartet: arasul-release.json (aus dem Artefakt) oder ein Git-Verzeichnis."
  fehler "  Ein Artefakt baut scripts/deploy/artefakt-bauen.sh."
  exit 1
fi
gut "Fassung ${FASSUNG} (Stand ${HASH:-unbekannt})"

# -----------------------------------------------------------------------------
# 1a. Der Benutzer muss UID 1000 haben (J41)
# -----------------------------------------------------------------------------
# Alle Container laufen als UID 1000 und lesen die Geheimnisse (config/secrets,
# Rechte 600) als Bindmount. Ein anderer Installateur legt sie mit seiner UID
# an, und jeder Dienst bricht danach still mit EACCES auf /run/secrets ab (am
# 02.10.2026 mit UID 1001 gemessen). Darum haelt die Installation hier an, vor
# jeder Aenderung am System. `--nur-vorbereiten` startet nichts und ist frei.
if [ "$NUR_VORBEREITEN" != true ] && [ "$(id -u)" -ne 1000 ]; then
  fehler "Dieser Benutzer hat UID $(id -u), die Container brauchen UID 1000: als der erste Benutzer des Geraets (UID 1000) neu anmelden und ./install.sh dort starten."
  exit 1
fi

# -----------------------------------------------------------------------------
# 2. Voraussetzungen
# -----------------------------------------------------------------------------
fehlt=0
for programm in docker openssl curl; do
  if ! command -v "$programm" >/dev/null 2>&1; then
    fehler "Es fehlt: ${programm}"
    fehlt=1
  fi
done
if ! docker compose version >/dev/null 2>&1; then
  fehler "Es fehlt: docker compose (Plugin V2)"
  fehlt=1
fi
if [ "$fehlt" -ne 0 ]; then
  fehler "Docker mit Compose installieren (Befehle in docs/ops/DEPLOYMENT.md, Abschnitt 2)"
  fehler "  oder das Ara-Kit das Geraet vorbereiten lassen, dann ./install.sh wiederholen."
  exit 1
fi
if ! docker info >/dev/null 2>&1; then
  fehler "Docker antwortet nicht. Laeuft der Dienst, und darf dieser Benutzer ihn ansprechen?"
  fehler "  sudo systemctl start docker && sudo usermod -aG docker \$USER   (danach neu anmelden)"
  fehlt=1
fi
[ "$fehlt" -eq 0 ] || exit 1
gut "Docker ist da und antwortet"

# -----------------------------------------------------------------------------
# 2a. Gibt es dieses Geraet schon?
# -----------------------------------------------------------------------------
# Der Schritt, der aus einer Installation eine Aktualisierung macht. Er steht
# VOR der `.env`, denn genau dort lag der Schaden: ohne `.env` erzeugte
# `interactive_setup.sh` bedingungslos neue Geheimnisse, waehrend der feste
# Projektname (`arasul-platform`) dieselben Volumes uebernahm. Alte Datenbank,
# neues Passwort -- und Postgres beachtet `POSTGRES_PASSWORD` nur beim ersten
# Anlegen, das Backend kaeme an seine eigene Datenbank nie mehr heran.
#
# Wo das Geraet steht, sagt Docker (`scripts/lib/installation.sh`). Geraten
# wird hier nichts mehr.
GERAET_HIER=false
if [ -f "${WURZEL}/.env" ]; then GERAET_HIER=true; fi

if [ -n "$UEBERNEHMEN" ]; then
  ALT="$(cd "$UEBERNEHMEN" 2>/dev/null && pwd || true)"
  if [ -z "$ALT" ]; then
    fehler "--uebernehmen ${UEBERNEHMEN}: dieses Verzeichnis gibt es nicht."
    exit 1
  fi
else
  ALT="$(installation_finden)"
fi

# Ein Verzeichnis, das seinen Zustand schon abgegeben hat, ist kein Geraet
# mehr -- auch wenn Docker es noch nennt. Genau dieser Fall tritt bei einem
# zweiten Anlauf ein: die Uebernahme ist durch, die alten Container laufen
# aber noch aus dem alten Ordner, weil der Bootstrap noch nicht so weit war.
if [ -n "$ALT" ] && [ "$ALT" != "$WURZEL" ] && [ -f "${ALT}/${ARASUL_ABGEGEBEN}" ]; then
  sagen "${ALT} hat sein Geraet bereits hierher abgegeben."
  AKTUALISIERUNG=true
  ALT=""
fi

if [ -n "$ALT" ] && [ "$ALT" != "$WURZEL" ]; then
  # Zwei Zuhause. Hier liegt eine `.env`, und anderswo laeuft ein Geraet -- es
  # gibt also zwei Verzeichnisse, die beide "das Geraet" sein koennten. Welches
  # es ist, weiss nur ein Mensch, und ein Umzug in dieser Lage wuerde die
  # Geheimnisse zweier Geraete vermengen.
  if [ "$GERAET_HIER" = true ]; then
    echo ""
    fehler "Hier liegt schon eine .env, und ein Geraet laeuft aus ${ALT}."
    fehler "  Zwei Verzeichnisse, die beide das Geraet sein koennten -- das"
    fehler "  entscheidet ein Mensch, nicht der Installer."
    fehler "  Ist ${WURZEL} das Geraet, dann halte den alten Stapel an:"
    fehler "    cd ${ALT} && docker compose down"
    fehler "  Ist es ${ALT}, dann installiere dort weiter."
    exit 1
  fi

  AKTUALISIERUNG=true
  echo ""
  sagen "Dieses Geraet gibt es schon: ${ALT}"
  sagen "Sein Zustand zieht hierher um. Danach ist ${WURZEL} das Geraet."

  # Der Umzug ist ein `rename` und kostet nichts, auch bei Modellen von
  # zweistelligen Gigabytes. Die Bind-Mounts der LAUFENDEN Container haengen am
  # Inode, nicht am Namen -- der alte Stapel laeuft waehrenddessen unbeirrt
  # weiter und wird erst abgeschaltet, wenn die neuen Images gebaut sind
  # (`./arasul bootstrap --aktualisierung`).
  if ! UMZUG="$(zustand_umziehen "$ALT" "$WURZEL")"; then
    fehler "Die Uebernahme ist nicht durchgelaufen. Beide Verzeichnisse ansehen:"
    fehler "  ${ALT}"
    fehler "  ${WURZEL}"
    exit 1
  fi

  # Die Rechte des Ordners kommen vom ARTEFAKT, nicht vom Geraet: beim
  # eintragsweisen Umzug bleibt das Zielverzeichnis stehen, und mit ihm seine
  # Rechte. `config/secrets/` ist der einzige Pfad dieser Liste, den das
  # Artefakt ueberhaupt mitbringt (wegen `README.md` und `.example/`) -- er kam
  # mit 755 aus dem Tar, waehrend er am alten Geraet 700 war. Ohne diese Zeile
  # waere ein Update eine stille Lockerung: die Geheimnisse des Geraets lesbar
  # fuer jeden, der auf dem Jetson ein Konto hat. Gemessen am 29.08.2026.
  chmod 700 "${WURZEL}/config/secrets" 2>/dev/null || true

  abgabe_vermerken "$ALT" "$WURZEL"
  gut "${UMZUG%% *} Zustandspfade uebernommen (Geheimnisse, Geraete-CA, Daten, Protokolle)"
  if [ "${UMZUG##* }" != "0" ]; then
    sagen "${UMZUG##* } Dateien lagen in beiden Ordnern und stammen aus dem Artefakt"
    sagen "  (z. B. config/secrets/README.md) -- es gilt die neue Fassung."
  fi
  if [ -f "${WURZEL}/.env" ]; then GERAET_HIER=true; fi
elif [ -n "$ALT" ]; then
  sagen "Dieses Verzeichnis ist die Installation dieses Geraets."
fi

# Zustand ohne Zuhause. Es gibt Volumes dieses Projekts -- also eine Datenbank,
# die einem Geraet gehoert --, aber weder hier noch anderswo eine Installation,
# die dazu passt. Frueher lief der Installer hier weiter und erzeugte frische
# Geheimnisse fuer eine fremde Datenbank. Jetzt haelt er an: eine Installation,
# die Daten unbrauchbar macht, ist schlimmer als eine, die nicht stattfindet.
if [ "$GERAET_HIER" = false ] && zustand_vorhanden; then
  echo ""
  fehler "Auf diesem Rechner liegen schon Daten des Projekts ${ARASUL_PROJEKT}:"
  zustand_volumes | sed 's/^/    /'
  fehler "  Wo das zugehoerige Verzeichnis steht, ist nicht zu ermitteln (kein"
  fehler "  Container dieses Projekts, kein Zeiger unter ${ARASUL_ZEIGER})."
  fehler ""
  fehler "  Wuerde hier weiter installiert, entstuenden neue Geheimnisse fuer eine"
  fehler "  alte Datenbank -- Postgres beachtet ein neues Passwort nicht, und das"
  fehler "  Geraet kaeme an seine eigenen Daten nicht mehr heran."
  fehler ""
  fehler "  Das Verzeichnis von Hand nennen:   ./install.sh --uebernehmen /pfad/zur/alten"
  fehler "  Oder das Geraet wirklich leeren:   sudo bash scripts/setup/factory-reset.sh"
  exit 1
fi

# -----------------------------------------------------------------------------
# 3. Konfiguration (.env)
# -----------------------------------------------------------------------------
# `GERAET_HIER` und nicht die Datei selbst: nach einer Uebernahme LIEGT die
# `.env` hier, und sie ist die alte. Sie bleibt es auch.
if [ "$GERAET_HIER" = true ]; then
  AKTUALISIERUNG=true
  sagen ".env ist schon da, sie bleibt unveraendert (bis auf Fassung, Netzname und lokale KI)"
  # Lokale KI (J66): ein Geraet von frueher hat nie gewaehlt und faehrt sie --
  # es behaelt sie. Ein Schalter bei der Aktualisierung aendert die Wahl.
  # BEVOR der Bootstrap Compose ruft; geht es nicht, geht hier nichts weiter.
  case "$LOKALE_KI" in
    ja|nein) lokale_ki_setzen "${WURZEL}/.env" "$LOKALE_KI" || { fehler ".env ist nicht zu schreiben."; exit 1; } ;;
    *)
      KI_SATZ="$(lokale_ki_nachtragen "${WURZEL}/.env")" || { fehler ".env ist nicht zu schreiben."; exit 1; }
      [ -z "$KI_SATZ" ] || sagen "$KI_SATZ"
      ;;
  esac
else
  # Lokale KI: Schalter, Frage oder Abbruch -- vor der ersten Datei.
  LOKALE_KI="$(lokale_ki_entscheiden "$LOKALE_KI")" || exit 1
  if [ -z "$PASSWORT" ]; then
    # 19 Zeichen aus dem Zufallsgenerator des Systems, mit garantiert einem
    # Grossbuchstaben, einem Kleinbuchstaben und einer Ziffer -- sonst weist
    # `validate_password` es zurueck, und der Installer bliebe an seiner
    # eigenen Regel haengen.
    #
    # `cut` und nicht `head -c`: `head` steigt nach 15 Zeichen aus, `tr`
    # schreibt in ein geschlossenes Rohr und endet mit 141, und unter
    # `pipefail` waere diese Zuweisung das stille Ende des Installers
    # (scripts/test/rohrbruch.py kennt den Fall). `cut` liest zu Ende.
    PASSWORT="Ara$(openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | cut -c1-15)9"
  fi
  sagen "Schreibe .env"
  ADMIN_PASSWORD="$PASSWORT" \
  ARASUL_NETZNAME="$NETZNAME" \
  ARASUL_LOKALE_KI="$LOKALE_KI" \
    bash "${WURZEL}/scripts/interactive_setup.sh" --non-interactive
fi

env_setzen "${WURZEL}/.env" SYSTEM_VERSION "$FASSUNG"
env_setzen "${WURZEL}/.env" BUILD_HASH "${HASH:-unbekannt}"
env_setzen "${WURZEL}/.env" MDNS_NAME "$NETZNAME"
gut "Fassung ${FASSUNG} steht in der .env"
if lokale_ki_an "${WURZEL}/.env"; then
  sagen "Lokale KI: ja, die Sprachmodelle laufen auf diesem Geraet"
else
  sagen "Lokale KI: nein, auf diesem Geraet laufen keine Sprachmodelle"
fi
# Ab hier spricht die .env; der Bootstrap soll keine zweite Meinung erben.
unset ARASUL_LOKALE_KI

# Der Zeiger auf dieses Verzeichnis. Er ist die zweite Quelle fuer die Frage
# "wo steht dieses Geraet" -- die erste ist Docker, und die schweigt, solange
# kein Container laeuft (frisch heruntergefahren, gleich nach dem Werksreset,
# eine Pruefung ohne Stapel). Geschrieben wird er JETZT und nicht am Ende:
# bricht der Bootstrap gleich darauf ab, ist das naechste Artefakt trotzdem in
# der Lage, dieses Verzeichnis zu finden, statt daneben neu zu installieren.
installation_merken "$WURZEL"

# -----------------------------------------------------------------------------
# 4. Netzname
# -----------------------------------------------------------------------------
# Unter welchem Namen ein Mitarbeiter das Geraet erreicht. `setup-mdns.sh`
# setzt beides, OHNE den Systemnamen anzufassen (J35): den Namen, den
# NetworkManager dem Router per DHCP meldet -- daher kommt `https://arasul/`
# OHNE `.local` -- und Avahi fuer den Rueckfall `https://arasul.local/`, falls
# der Router keine Namen aus DHCP aufloest.
#
# Vor dem Bootstrap, weil das Zertifikat auf diesen Namen ausgestellt wird.
# Braucht root; ohne sudo ohne Rueckfrage bleibt es beim Namen, den das System
# schon hat, und das Geraet ist ueber seine IP erreichbar.
if [ "$NUR_VORBEREITEN" = true ]; then
  sagen "Netzname wird nicht gesetzt (--nur-vorbereiten)."
elif [ "${ARASUL_TROCKENLAUF:-}" = "ohne-gpu" ]; then
  achtung "UEBERSPRUNGEN (Trockenlauf): Netzname -- der Laeufer behaelt seinen Namen."
elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
  # Die Ausgabe wird gelesen und nicht weggeworfen: scheitert es, steht der
  # Grund da (bis J35 hiess es nur "nicht gesetzt").
  if mdns_ausgabe="$(sudo -n MDNS_NAME="$NETZNAME" bash "${WURZEL}/scripts/setup/setup-mdns.sh" 2>&1)"; then
    gut "Netzname ${NETZNAME} gesetzt (DHCP-Name und mDNS, Systemname bleibt $(hostname))"
    printf '%s\n' "$mdns_ausgabe" | grep -E 'DHCP|nmcli|Warn|⚠' | sed 's/^/    /' || true
  else
    achtung "Warnung: Netzname nicht gesetzt: $(printf '%s\n' "$mdns_ausgabe" | awk 'NF { z = $0 } END { print z }')"
    achtung "Das Geraet bleibt ueber seine IP erreichbar."
  fi
else
  achtung "Kein sudo ohne Rueckfrage: Netzname nicht gesetzt. Nachholen mit"
  achtung "  sudo MDNS_NAME=${NETZNAME} bash ${WURZEL}/scripts/setup/setup-mdns.sh"
fi

# -----------------------------------------------------------------------------
# Halt fuer die Pruefung
# -----------------------------------------------------------------------------
# Bis hierher wurde nichts am System veraendert -- nur die `.env` geschrieben.
# Alles Weitere (systemd-Unit, Bootstrap) greift ein und braucht ein Geraet.
if [ "$NUR_VORBEREITEN" = true ]; then
  echo ""
  gut "Vorbereitet. Der Bootstrap ist auf Wunsch ausgelassen (--nur-vorbereiten)."
  if [ "$AKTUALISIERUNG" = true ]; then
    echo "  Weiter ginge es mit: ./arasul bootstrap --aktualisierung"
  else
    echo "  Weiter ginge es mit: ./arasul bootstrap"
  fi
  echo ""
  exit 0
fi

# -----------------------------------------------------------------------------
# 5. Beim Neustart wieder hochfahren
# -----------------------------------------------------------------------------
# Die Compose-Dienste tragen `restart: always`, kommen nach einem Stromausfall
# also von selbst zurueck, SOBALD der Docker-Dienst laeuft. Die Unit hier ist
# die Stufe darueber: sie faehrt den Stapel in der richtigen Reihenfolge hoch
# (`ordered-startup.sh`) statt alle dreizehn Container gleichzeitig auf einen
# gerade erst gestarteten Orin loszulassen.
#
# VOR dem Bootstrap, seit dem 28.08.2026: der Bootstrap endet mit der
# Erstausgabe -- Startpasswort und Kit-Schluessel --, und was danach noch auf
# den Bildschirm laeuft, schiebt genau die beiden Zeilen nach oben, die der
# Mensch abschreiben soll.
#
# Bei einer Aktualisierung ist dieser Schritt nicht Beiwerk, sondern der, der
# die Unit vom alten auf das neue Verzeichnis umhaengt: sie traegt
# `WorkingDirectory=<Fassungsordner>`, und wer sie vergisst, hat nach dem
# naechsten Stromausfall wieder den alten Stand. Ueberschrieben wird dieselbe
# Datei, also gibt es die alte danach nicht mehr.
#
# Geschrieben wird sie von `scripts/system/einheiten-installieren.sh` (J35),
# demselben Skript, das Bootstrap und Deploy rufen. Hier NUR die Plattform:
# Deadman-Switch und Watchdog kommen erst nach dem Rauchtest dazu, sonst
# startete der Schalter einen Agenten neu, den der Bootstrap gerade baut.
if [ "${ARASUL_TROCKENLAUF:-}" = "ohne-gpu" ]; then
  achtung "UEBERSPRUNGEN (Trockenlauf): arasul-platform.service -- der Laeufer ist kein Geraet."
elif command -v systemctl >/dev/null 2>&1; then
  if bash "${WURZEL}/scripts/system/einheiten-installieren.sh" --nur-plattform >/dev/null 2>&1; then
    gut "Startet nach einem Neustart von selbst (arasul-platform.service)"
  else
    achtung "arasul-platform.service nicht installiert (kein sudo ohne Rueckfrage)."
    achtung "  Ohne sie startet die Plattform nach einem Stromausfall trotzdem"
    achtung "  (die Container tragen restart: always), aber ohne geordnete Reihenfolge."
    achtung "  Nachholen: bash ${WURZEL}/scripts/system/einheiten-installieren.sh"
  fi
fi

# -----------------------------------------------------------------------------
# 6. Der Bootstrap macht den Rest -- und sagt das letzte Wort
# -----------------------------------------------------------------------------
# Hardware, Zertifikate, Images, Datenbank, Administrator, Kit-Schluessel,
# Rauchtest. Und zum Schluss die Erstausgabe: Startpasswort und
# Kit-Schluessel, auf dem Bildschirm und in `config/secrets/erstausgabe.txt`
# (scripts/util/erstausgabe.sh). Sie stand hier bis zum 28.08.2026 ein zweites
# Mal -- an zwei Orten, von denen der eine bei rotem Rauchtest gar nicht erst
# erreicht wurde. Jetzt sagt sie der Bootstrap, und nur der.
# Was mit SSH geschieht, in einem Satz und VOR dem Bootstrap (J35,
# 27.09.2026): eine Aktualisierung haertet nicht nach -- am 26.09.2026 legte
# das Update auf 0.8.11 am Orin SSH ungefragt auf 2222 und sperrte Passwoerter.
# Gehaertet wird bei der Erstinstallation, abwaehlbar mit --ssh-behalten, und
# bei einer Aktualisierung nur mit --haerten. Was wirklich geschah, sagt die
# Schlussmeldung (`config/ssh-satz`, geschrieben von scripts/security/haerten.sh).
if [ "${ENABLE_SSH_HARDENING:-true}" = false ] && [ "${ENABLE_FIREWALL:-true}" = false ]; then
  sagen "SSH: bleibt, wie es ist -- die Haertung ist abgewaehlt (--ssh-behalten)."
elif [ "$AKTUALISIERUNG" = true ] && [ "${ARASUL_HAERTEN:-nein}" != ja ]; then
  sagen "SSH: bleibt bei dieser Aktualisierung, wie es ist (auch ufw und fail2ban); haerten nur mit --haerten."
else
  sagen "SSH: wird gehaertet (Port 2222, Anmeldung nur mit Schluessel, fail2ban, Firewall); abwaehlen mit --ssh-behalten."
fi

if [ "$AKTUALISIERUNG" = true ]; then
  sagen "Aktualisierung laeuft. Die Images werden hier gebaut, WAEHREND der alte"
  sagen "Stapel noch laeuft; abgeschaltet wird erst danach."
  echo ""
  exec bash "${WURZEL}/arasul" bootstrap --aktualisierung
fi

sagen "Bootstrap laeuft. Das dauert, weil die Images am Geraet gebaut werden."
echo ""
exec bash "${WURZEL}/arasul" bootstrap
