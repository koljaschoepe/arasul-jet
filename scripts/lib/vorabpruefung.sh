#!/bin/bash
# =============================================================================
# Traegt dieser Rechner Arasul? (J69, 31.12.2026)
# =============================================================================
# Alles, was eine Erstinstallation voraussetzt, geprueft VOR der ersten
# Aenderung am System, und zwar alles auf einmal: wer auf einem gemieteten
# Server fuenfmal hintereinander an der naechsten Huerde haelt, gibt auf. Je
# Verstoss steht da, was fehlt und was zu tun ist.
#
# Die Pruefung aendert nichts. Eine Aktualisierung laeuft nicht hier durch: das
# Geraet laeuft ja schon, und seine Ports belegt es selbst.
#
# Braucht lokale-ki.sh (Plattengrenzen, Grafikkarte). Wird mit `source` geladen.
# `VORAB_WURZEL` stellt fuer den Test /proc, /run und /sys um.
# =============================================================================

# Ein Server mit "4 GB" meldet rund 3,8 GiB, weil Kern und Firmware ihren Teil
# schon genommen haben.
RAM_MIN_MB=3500
KERNE_MIN=2
COMPOSE_MIN='2.20'

VORAB_FEHLT=0

vorab_fehlt() { # <was fehlt> <abhilfe>...
  VORAB_FEHLT=$((VORAB_FEHLT + 1))
  printf '  %s. %s\n' "$VORAB_FEHLT" "$1"
  shift
  local zeile
  for zeile in "$@"; do printf '       %s\n' "$zeile"; done
}

ram_mb() {
  local kb
  kb="$(awk '/^MemTotal:/ { print $2 }' "${VORAB_WURZEL:-}/proc/meminfo" 2>/dev/null || true)"
  echo $((${kb:-0} / 1024))
}

_vorab_frei_gb() { # <pfad>, der Pfad oder sein naechster vorhandener Ordner
  local pfad="$1" kb
  while [ ! -d "$pfad" ] && [ "$pfad" != / ]; do pfad="$(dirname "$pfad")"; done
  kb="$(df -Pk "$pfad" 2>/dev/null | awk 'NR == 2 { print $4 }' || true)"
  echo $((${kb:-0} / 1024 / 1024))
}

# Wer haelt diesen Port auf der Adresse, auf der Arasul ihn braucht? Druckt die
# fremde Adresse. `127.0.0.2:443` stoert eine Bindung an 127.0.0.1 nicht.
_vorab_port_belegt() { # <port> <bindung>
  local port="$1" bindung="$2" adresse
  while read -r adresse; do
    [ -n "$adresse" ] || continue
    adresse="${adresse%:*}"
    adresse="${adresse%%%*}"
    case "$bindung" in
      ''|0.0.0.0) case "$adresse" in '[::1]') continue ;; esac ;;
      *) case "$adresse" in "$bindung"|0.0.0.0|'*'|'[::]') ;; *) continue ;; esac ;;
    esac
    printf '%s\n' "$adresse"
    return 0
  done <<<"$(ss -Hltn 2>/dev/null | awk -v p=":${port}" 'substr($4, length($4) - length(p) + 1) == p { print $4 }')"
  return 0
}

vorab_programme() {
  local programm fehlen=''
  for programm in docker openssl curl ip; do
    command -v "$programm" >/dev/null 2>&1 || fehlen="$fehlen $programm"
  done
  case "$fehlen" in
    *docker*)
      vorab_fehlt "Docker fehlt." \
        "Installieren: curl -fsSL https://get.docker.com | sudo sh" \
        "oder die Befehle in docs/ops/DEPLOYMENT.md, Abschnitt 2." ;;
  esac
  fehlen="${fehlen/ docker/}"
  fehlen="${fehlen/ ip/ iproute2}"
  if [ -n "$fehlen" ]; then
    vorab_fehlt "Es fehlt:${fehlen}" "Installieren: sudo apt-get install -y${fehlen}"
  fi
  command -v docker >/dev/null 2>&1 || return 0

  local fassung
  fassung="$(docker compose version --short 2>/dev/null || true)"
  fassung="${fassung#v}"
  if [ -z "$fassung" ]; then
    vorab_fehlt "docker compose (Plugin V2) fehlt." \
      "Installieren: sudo apt-get install -y docker-compose-plugin (Docker-Quelle) oder docker-compose-v2 (Ubuntu)"
  elif [ "$(printf '%s\n%s\n' "$COMPOSE_MIN" "$fassung" | sort -V | sed -n '1p')" != "$COMPOSE_MIN" ]; then
    vorab_fehlt "docker compose ${fassung} ist zu alt, gebraucht wird ${COMPOSE_MIN} oder neuer." \
      "Docker aus der Docker-Quelle erneuern: curl -fsSL https://get.docker.com | sudo sh"
  fi
  if ! docker info >/dev/null 2>&1; then
    vorab_fehlt "Docker antwortet diesem Benutzer nicht." \
      "Dienst starten: sudo systemctl enable --now docker" \
      "Benutzer zulassen: sudo usermod -aG docker \$USER, danach neu anmelden."
  fi
}

vorab_rechner() { # <ja|nein lokale KI> <arasul-ordner>
  local ki="$1" ordner="$2" w="${VORAB_WURZEL:-}" wert art

  art="$(uname -m)"
  case "$art" in
    x86_64|aarch64|arm64) ;;
    *) vorab_fehlt "Die Architektur ${art} wird nicht unterstuetzt." "Gebraucht wird ein 64-Bit-System (x86_64 oder ARM64)." ;;
  esac
  if [ ! -d "${w}/run/systemd/system" ]; then
    vorab_fehlt "Dieses System laeuft ohne systemd (etwa in einem Container)." \
      "Ohne systemd startet Arasul nach einem Neustart nicht. Einen Server mit voller Virtualisierung (KVM) und Ubuntu oder Debian nehmen."
  fi

  if [ "$ki" = ja ] && ! gpu_vorhanden; then
    vorab_fehlt "Lokale KI ist gewaehlt, aber keine NVIDIA-Grafikkarte zu finden." \
      "Ohne Sprachmodelle am Geraet installieren: ./install.sh --ohne-lokale-ki" \
      "Ist eine Karte eingebaut, zuerst ihren Treiber installieren."
  fi
  wert="$(nproc 2>/dev/null || echo 0)"
  if [ "$wert" -lt "$KERNE_MIN" ]; then
    vorab_fehlt "${wert} Prozessorkern(e), gebraucht werden ${KERNE_MIN}." "Beim Anbieter die naechste Groesse waehlen."
  fi
  wert="$(ram_mb)"
  if [ "$wert" -lt "$RAM_MIN_MB" ]; then
    vorab_fehlt "${wert} MB Arbeitsspeicher, gebraucht werden 4 GB (empfohlen 8 GB)." \
      "Beim Anbieter die naechste Groesse waehlen."
  fi

  local grenze="$PLATTE_MIN_OHNE_KI" docker_ordner pfad
  if [ "$ki" = ja ]; then grenze="$PLATTE_MIN_MIT_KI"; fi
  docker_ordner="$(docker info --format '{{.DockerRootDir}}' 2>/dev/null || true)"
  for pfad in "$ordner" "$docker_ordner"; do
    [ -n "$pfad" ] || continue
    wert="$(_vorab_frei_gb "$pfad")"
    if [ "$wert" -lt "$grenze" ]; then
      vorab_fehlt "${wert} GB frei unter ${pfad}, gebraucht werden ${grenze} GB." \
        "Platz schaffen (docker system df zeigt, was Docker belegt) oder die Platte vergroessern."
      break
    fi
  done
  if [ ! -w "$ordner" ]; then
    vorab_fehlt "In ${ordner} darf dieser Benutzer nicht schreiben." "sudo chown -R \$(id -un): ${ordner}"
  fi
}

vorab_docker() {
  local wert w="${VORAB_WURZEL:-}"
  docker info >/dev/null 2>&1 || return 0
  wert="$(docker info --format '{{.MemoryLimit}}' 2>/dev/null || true)"
  if [ "$wert" = false ]; then
    vorab_fehlt "Der Kern kann den Speicher von Containern nicht begrenzen (cgroup memory ist aus)." \
      "In /etc/default/grub an GRUB_CMDLINE_LINUX anhaengen: cgroup_enable=memory" \
      "Danach: sudo update-grub && sudo reboot"
  fi
  # Der Sicherungsdienst sieht eine angesteckte Platte ueber `rslave`; Docker
  # lehnt das ab, wenn `/` seine Einhaengungen nicht weitergibt.
  if [ -r "${w}/proc/self/mountinfo" ] &&
    ! awk '$5 == "/" { for (i = 7; i <= NF && $i != "-"; i++) if ($i ~ /^(shared|master):/) ok = 1 } END { exit !ok }' "${w}/proc/self/mountinfo"; then
    vorab_fehlt "Das Dateisystem / gibt Einhaengungen nicht an Container weiter." \
      "Einmalig: sudo mount --make-rshared /" \
      "Dauerhaft uebernimmt das systemd; auf einem Server ohne systemd geht es nicht."
  fi
}

vorab_netz() { # <bindung>
  local port wer bindung="$1"
  if command -v ss >/dev/null 2>&1; then
    for port in "${HTTP_PORT:-80}" "${HTTPS_PORT:-443}" "${FIRMENORDNER_PORT:-8443}"; do
      wer="$(_vorab_port_belegt "$port" "$bindung")"
      if [ -n "$wer" ]; then
        vorab_fehlt "Port ${port} ist schon belegt (${wer})." \
          "Wer ihn haelt: sudo ss -ltnp '( sport = :${port} )'" \
          "Den Dienst beenden, oft ist es ein vorinstallierter Webserver: sudo systemctl disable --now apache2 nginx"
      fi
    done
    wer="$(_vorab_port_belegt "${TRAEFIK_DASHBOARD_PORT:-8080}" 127.0.0.1)"
    if [ -n "$wer" ]; then
      vorab_fehlt "Port ${TRAEFIK_DASHBOARD_PORT:-8080} ist schon belegt (${wer})." \
        "Wer ihn haelt: sudo ss -ltnp '( sport = :${TRAEFIK_DASHBOARD_PORT:-8080} )'"
    fi
  fi
  # Jede Antwort zaehlt, auch 401: gefragt ist die Verbindung.
  wer="$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 https://registry-1.docker.io/v2/ 2>/dev/null || true)"
  if [ "${wer:-000}" = 000 ]; then
    vorab_fehlt "Die Docker-Registry (registry-1.docker.io) ist nicht erreichbar." \
      "Ausgehende Verbindungen auf Port 443 und die Namensaufloesung pruefen: curl -I https://registry-1.docker.io/v2/"
  fi
}

# Der Benutzer mit UID 1000: alle Container laufen als 1000 und lesen die
# Geheimnisse (Rechte 600) als Bindmount. Ein anderer Installateur legt sie mit
# seiner UID an, und jeder Dienst bricht still mit EACCES ab (J41).
vorab_benutzer() { # <arasul-ordner>
  local uid name
  uid="${VORAB_UID:-$(id -u)}"
  if [ "$uid" -eq 1000 ]; then return 0; fi
  name="$(getent passwd 1000 2>/dev/null | cut -d: -f1 || true)"
  if [ "$uid" -eq 0 ]; then
    vorab_fehlt "Installiert wird nicht als root, die Container brauchen den Benutzer mit UID 1000${name:+ (hier: ${name})}." \
      "Das uebernimmt der Installer: ./install.sh --benutzer-anlegen" \
      "Er legt den Benutzer an${name:+ (${name} gibt es schon)}, gibt ihm Docker, sudo und die SSH-Schluessel von root, zieht mit diesem Ordner in dessen Heimatordner um und installiert dort weiter."
  elif [ -n "$name" ]; then
    vorab_fehlt "Dieser Benutzer hat UID ${uid}, die Container brauchen UID 1000 (hier: ${name})." \
      "Als ${name} anmelden und ./install.sh dort starten."
  else
    vorab_fehlt "Dieser Benutzer hat UID ${uid}, die Container brauchen UID 1000, und den gibt es hier noch nicht." \
      "Anlegen und dort weitermachen: sudo $1/install.sh --benutzer-anlegen"
  fi
}

# Alles zusammen. Rueckgabe 1, wenn etwas fehlt; die Liste steht dann auf stdout.
# `ohne-benutzer` laesst die UID aus (der Aufrufer legt ihn gleich an).
vorabpruefung() { # <ja|nein lokale KI> <arasul-ordner> <bindung> [ohne-benutzer]
  VORAB_FEHLT=0
  vorab_programme
  vorab_rechner "$1" "$2"
  vorab_docker
  vorab_netz "$3"
  [ "${4:-}" = ohne-benutzer ] || vorab_benutzer "$2"
  [ "$VORAB_FEHLT" -eq 0 ]
}
